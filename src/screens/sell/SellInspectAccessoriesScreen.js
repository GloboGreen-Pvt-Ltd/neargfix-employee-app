import React, { useRef, useState } from 'react';
import { ScrollView } from 'react-native';
import { updatePickupStatus } from '../../api/pickups';
import { notify } from '../../components/confirm';
import { userMessage } from '../../utils/userMessages';
import { SellCta, SellPage, PrefillNote } from './sellKit';
import { ACCESSORIES, AccessoriesSection, WARRANTY, WarrantySection, hasWarrantyQuestion, norm } from '../../components/deviceCondition';

// Accessories & Warranty — the customer app's lists and the shared Device Condition
// tiles (components/deviceCondition), then the inspection is saved with Device Collected
// (SellPickupController status DEVICE_PICKED_UP + inspection). A pick that differs from the
// customer's is flagged. One request at a time; the toast follows the server's answer.
export default function SellInspectAccessoriesScreen({ navigation, route }) {
  const params = route.params || {};
  const hints = params.editHints || {};
  const noWarranty = !hasWarrantyQuestion(params.device);
  const list = ACCESSORIES;
  const custAcc = hints.accessories?.length ? new Set(hints.accessories.map((a) => norm(a?.label || ACCESSORIES.find((x) => x.id === String(a?.accessoryCode || '').toLowerCase())?.label))) : undefined;
  const priorCodes = new Set((hints.accessories || []).map((a) => String(a?.accessoryCode || '').toLowerCase()).filter(Boolean));
  const [accessories, setAccessories] = useState(() => list.filter((a) => priorCodes.has(a.id)).map((a) => a.id));
  const [warranty, setWarranty] = useState(() => (WARRANTY.some((w) => w.id === hints.warrantyCode) ? hints.warrantyCode : null));
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);
  const toggle = (id) => setAccessories((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const submit = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    const inspection = {
      device: params.device || null,
      workingCondition: params.workingCondition || null,
      screeningAnswers: params.screeningAnswers || [],
      conditions: params.conditions || [],
      issues: params.issues || [],
      accessories: list.filter((a) => accessories.includes(a.id)).map((a) => ({ accessoryCode: a.id, label: a.label })),
      warrantyCode: noWarranty ? null : warranty,
      warrantyLabel: noWarranty ? null : WARRANTY.find((w) => w.id === warranty)?.label || null,
    };
    try {
      await updatePickupStatus(params.bookingId, 'DEVICE_PICKED_UP', { inspection });
      notify('Device collected', 'Inspection saved. Take the device to the shop.', { type: 'success' });
      navigation.popTo('PickupAssign');
    } catch (e) {
      const code = e?.payload?.code;
      if (code === 'STALE_STATUS' || code === 'NOT_ASSIGNED') {
        notify('Pickup changed', 'This pickup was updated. Showing the latest status.', { type: 'info' });
        navigation.popTo('PickupAssign');
      } else {
        notify('Could not save inspection', userMessage(e, 'Please try again.'), { type: 'error' });
      }
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };

  return (
    <SellPage
      title={noWarranty ? 'Accessories' : 'Accessories & Warranty'}
      subtitle="Accessories and warranty"
      navigation={navigation}
      footer={<SellCta title="Collect Device" onPress={submit} disabled={!noWarranty && !warranty} loading={saving} />}
    >
      <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 4, paddingBottom: 24 }}>
        {hints.accessories?.length || hints.warrantyCode ? <PrefillNote /> : null}
        <AccessoriesSection selected={accessories} onToggle={toggle} items={list} compare={custAcc} />
        {!noWarranty ? (
          <WarrantySection value={warranty} onPick={setWarranty} compare={WARRANTY.find((w) => w.id === hints.warrantyCode)?.label} />
        ) : null}
      </ScrollView>
    </SellPage>
  );
}
