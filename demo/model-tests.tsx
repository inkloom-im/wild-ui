import { useEffect, useRef, useState } from 'react';
import { StackTrace, type ChatTasks, type MessagePart, type TestResult } from '../src';

interface Sample { id: string; name: string; region: string; concurrency: number }
interface Run { results: TestResult[]; warm: boolean }
interface Suite { model: Sample; runs: Run[]; selected: number }

function simulate(model: Sample, attempt: number, warm: boolean): Run {
  // The first local sample has a cold start. A regular retry recovers, while
  // the assisted retry also prewarms the simulated connection.
  const latency = warm ? 210 : attempt === 1 ? 1260 : 420;
  const timedOut = latency > 1000;
  const results: TestResult[] = [
    { id: 'route', title: '区域路由 · ' + model.region, state: 'passed', durationMs: 18 },
    { id: 'limit', title: '并发上限 · ' + model.concurrency, state: 'passed', durationMs: 12 },
    { id: 'first', title: '首包响应时间', durationMs: latency, state: timedOut ? 'failed' : 'passed',
      details: timedOut && <>
        <div>预期不超过 1000 ms，实际 {latency} ms。首次连接超时，重试前可让 AI 在模拟测试中预热连接。</div>
        <StackTrace title="失败堆栈" message={'TimeoutError: ' + model.id + ' 首包超时'} defaultExpanded frames={[
          { id: 'check', label: 'checkFirstChunk', location: 'checks/stream.ts:28:9' },
          { id: 'suite', label: 'runModelTests', location: 'checks/model.ts:14:3' },
        ]}/>
      </> },
    { id: 'format', title: '流式响应格式', state: 'passed', durationMs: 36 },
    { id: 'image', title: '图片输入 · 未提供样本', state: 'skipped' },
  ];
  return { results, warm };
}

export function useModelTests(model: Sample) {
  const [suites, setSuites] = useState<Record<string, Suite>>({});
  const sequence = useRef(0);
  const timers = useRef(new Set<number>());
  useEffect(() => {
    const active = timers.current;
    return () => { active.forEach(id => window.clearTimeout(id)); active.clear(); };
  }, []);

  function startTests(): MessagePart {
    const runId = 'suite-' + ++sequence.current;
    const sample = { id: model.id, name: model.name, region: model.region, concurrency: model.concurrency };
    const suite = { model: sample, runs: [simulate(sample, 1, false)], selected: 0 };
    setSuites(previous => ({ ...previous, [runId]: suite }));
    return { type: 'test-results', id: 'tests', label: '模型服务测试', runId };
  }

  const testResults: ChatTasks['testResults'] = runId => {
    const suite = suites[runId];
    if (!suite) return;
    const { model: sample, runs, selected } = suite;
    const run = runs[selected];
    const running = run.results.some(item => item.state === 'running');

    function update(next: Suite) {
      setSuites(previous => ({ ...previous, [runId]: next }));
    }

    function rerun(warm: boolean) {
      if (running) return;
      const pending: Run = { warm, results: run.results.map(({ id, title }, i) =>
        ({ id, title, state: i === 0 ? 'running' : 'pending' })) };
      const next = { model: sample, runs: [...runs, pending], selected: runs.length };
      update(next);
      const timer = window.setTimeout(() => {
        timers.current.delete(timer);
        update({ ...next, runs: [...runs, simulate(sample, runs.length + 1, warm)] });
      }, 1100);
      timers.current.add(timer);
    }

    return {
      title: sample.name + ' · 服务测试',
      results: run.results,
      actions: <label className="model-test-history">模拟记录
        <select className="rw-input" aria-label="测试运行记录" disabled={running} value={selected}
          onChange={event => update({ ...suite, selected: Number(event.target.value) })}>
          {runs.map((entry, index) => <option key={index} value={index}>
            第 {index + 1} 次{entry.warm ? ' · 已预热' : ''}
          </option>)}
        </select>
      </label>,
      onRerun: () => rerun(run.warm),
      onFix: () => rerun(true),
    };
  };
  return { testResults, startTests };
}
