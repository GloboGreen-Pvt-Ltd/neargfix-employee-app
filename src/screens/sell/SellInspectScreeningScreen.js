import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView } from 'react-native';
import { getScreeningQuestions } from '../../api/master';
import { SellCta, SellLoader, SellPage, PrefillNote } from './sellKit';
import { FALLBACK_QUESTIONS, ScreeningSection, compareMaps, normalizeCondition, seedAnswers, toSubmission } from '../../components/deviceCondition';

// Same questions and the same card as the customer app's Device Condition page
// (shared components/deviceCondition), pre-answered from the customer's order
// (params.editHints, SellPickupController …/evaluation). A different answer is
// flagged with what the customer said; the customer's record is never changed.
export default function SellInspectScreeningScreen({ navigation, route }) {
  const params = route.params || {};
  const flow = params.workingCondition === 'DEAD' ? 'DEAD' : 'WORKING';
  const prior = params.editHints?.screeningAnswers || [];
  const cmp = useMemo(() => compareMaps(normalizeCondition(params.editHints)), [params.editHints]);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      const list = await getScreeningQuestions(flow, params.device?.categoryId).catch(() => []);
      const qs = list.length ? list : FALLBACK_QUESTIONS[flow];
      if (!alive) return;
      setQuestions(qs);
      setAnswers(seedAnswers(qs, prior));
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [flow]); // eslint-disable-line react-hooks/exhaustive-deps

  const done = questions.length > 0 && questions.every((q) => answers[q.id]);
  const next = () => navigation.navigate('SellInspectScreen', {
    ...params,
    screeningAnswers: toSubmission({ questions, answers }).screeningAnswers,
  });

  return (
    <SellPage title="Screening Question" subtitle="A few quick questions" navigation={navigation} footer={<SellCta onPress={next} disabled={!done} />}>
      {loading ? <SellLoader /> : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 4, paddingBottom: 24 }}>
          {prior.length ? <PrefillNote /> : null}
          <ScreeningSection questions={questions} answers={answers} compare={cmp.screening} onAnswer={(id, opt) => setAnswers((a) => ({ ...a, [id]: opt }))} />
        </ScrollView>
      )}
    </SellPage>
  );
}
