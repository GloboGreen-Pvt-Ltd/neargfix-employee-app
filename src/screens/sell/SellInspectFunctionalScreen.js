import React, { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';
import { getFunctionalIssues } from '../../api/master';
import { SellCta, SellLoader, SellPage, PrefillNote } from './sellKit';
import { FALLBACK_ISSUES, FunctionalIssuesSection, categoryKey, compareMaps, hasConditionData, issueNameMap, normalizeCondition, issuesFor, seedIssues, toSubmission } from '../../components/deviceCondition';

// Functional issues — the customer app's list and pictures (shared
// components/deviceCondition), multi-select, pre-selected from the customer's
// order; an issue the customer did not report (or one not found) is flagged.
export default function SellInspectFunctionalScreen({ navigation, route }) {
  const params = route.params || {};
  const prior = params.editHints?.issues || [];
  const [custIssues, setCustIssues] = useState(undefined); // the customer's issues (names), for the difference flags
  const [issues, setIssues] = useState([]);
  const [picked, setPicked] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      const list = await getFunctionalIssues(params.device?.categoryId).catch(() => []);
      const all = issuesFor(list, categoryKey(params.device, params), FALLBACK_ISSUES); // same per-category list as the customer
      if (!alive) return;
      setIssues(all);
      const cust = normalizeCondition(params.editHints, issueNameMap(all));
      if (hasConditionData(cust)) setCustIssues(compareMaps(cust).issues);
      setPicked(seedIssues(all, prior));
      setLoading(false);
    })();
    return () => { alive = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const next = () => navigation.navigate('SellInspectAccessories', {
    ...params,
    issues: toSubmission({ issues, picked }).issues,
  });

  return (
    <SellPage
      title="Functional"
      subtitle="Select any issues"
      navigation={navigation}
      footer={<SellCta title={picked.length ? `Continue (${picked.length} issue${picked.length === 1 ? '' : 's'})` : 'Continue'} onPress={next} />}
    >
      {loading ? <SellLoader /> : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 4, paddingBottom: 24 }}>
          {prior.length ? <PrefillNote /> : null}
          <FunctionalIssuesSection issues={issues} picked={picked} onToggle={toggle} compare={custIssues} />
        </ScrollView>
      )}
    </SellPage>
  );
}
