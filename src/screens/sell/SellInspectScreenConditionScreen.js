import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView } from 'react-native';
import { getConditionGroups, getConditionOptions } from '../../api/master';
import { SellCta, SellLoader, SellPage, PrefillNote } from './sellKit';
import {
  ConditionGroupsSection, FALLBACK_GROUPS, compareMaps, normalizeCondition, seedConditions, sortGroups, toSubmission,
} from '../../components/deviceCondition';

// Screen and body condition — the customer app's condition groups / options and
// picture tiles (shared components/deviceCondition), one pick per group,
// pre-selected from the customer's order; a different pick is flagged.
export default function SellInspectScreenConditionScreen({ navigation, route }) {
  const params = route.params || {};
  const prior = params.editHints?.conditions || [];
  const cmp = useMemo(() => compareMaps(normalizeCondition(params.editHints)), [params.editHints]);
  const [groups, setGroups] = useState([]);
  const [optsByGroup, setOptsByGroup] = useState({});
  const [selected, setSelected] = useState({}); // groupId -> { id, optionId, label, groupCode, groupName }
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      const list = await getConditionGroups(params.device?.categoryId).catch(() => []);
      const gs = sortGroups(list.length ? list : FALLBACK_GROUPS);
      const map = {};
      if (list.length) {
        const rows = await Promise.all(gs.map((g) => getConditionOptions(g.id).catch(() => [])));
        gs.forEach((g, i) => { map[g.id] = rows[i]; });
      }
      if (!alive) return;
      setGroups(gs);
      setOptsByGroup(map);
      setSelected(seedConditions(gs, map, prior));
      setLoading(false);
    })();
    return () => { alive = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const done = groups.length > 0 && groups.every((g) => selected[g.id]);
  const next = () => navigation.navigate('SellInspectFunctional', {
    ...params,
    conditions: toSubmission({ selected }).conditions,
  });

  return (
    <SellPage title="Screen" subtitle="Screen and body condition" navigation={navigation} footer={<SellCta onPress={next} disabled={!done} />}>
      {loading ? <SellLoader /> : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 4, paddingBottom: 24 }}>
          {prior.length ? <PrefillNote /> : null}
          <ConditionGroupsSection
            groups={groups}
            optsByGroup={optsByGroup}
            selected={selected}
            device={params.device}
            compare={cmp.conditions}
            onPick={(g, o) => setSelected((s) => ({ ...s, [g.id]: { id: o.id, optionId: o.optionId, label: o.label, groupCode: g.code, groupName: g.name } }))}
          />
        </ScrollView>
      )}
    </SellPage>
  );
}
