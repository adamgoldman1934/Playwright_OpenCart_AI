/**
 * Custom HTML Reporter for Playwright
 * Based on the supplied reporter fragments; completed and corrected.
 */
import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult,
  TestStep,
} from '@playwright/test/reporter';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { createHash } from 'node:crypto';

interface StepData {
  title: string;
  category: string;
  duration: number;
  status: 'passed' | 'failed' | 'skipped';
  startTime: string;
  error?: string;
  errorStackTrace?: string;
  consoleLogs: string[];
  stepIndex: number;
  videoStartTime: number;
  videoEndTime: number;
}

interface TestData {
  id: string;
  title: string;
  fullTitle: string;
  file: string;
  describePath: string[];
  location: string;
  duration: number;
  status: 'passed' | 'failed' | 'skipped' | 'timedOut';
  retry: number;
  screenshots: { name: string; path: string }[];
  steps: StepData[];
  video: string;
  trace: string;
  error?: string;
  errorStack?: string;
  tags: string[];
  consoleLogs: string[];
}

interface FileGroup {
  title: string;
  file: string;
  describes: Map<string, TestData[]>;
  stats: { passed: number; failed: number; skipped: number; total: number };
}
interface SuiteStats {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  flaky: number;
}
interface StatusCounts {
  passed: number;
  failed: number;
  skipped: number;
  timedOut: number;
  broken: number;
  unknown: number;
}
interface SeverityStatusCounts {
  passed: number;
  failed: number;
  skipped: number;
  broken: number;
}
interface SeverityCounts {
  blocker: SeverityStatusCounts;
  critical: SeverityStatusCounts;
  normal: SeverityStatusCounts;
  minor: SeverityStatusCounts;
  trivial: SeverityStatusCounts;
}
interface DurationBucket { label: string; count: number }
interface DurationTrendPoint { order: number; duration: number; title: string }
interface ChartData {
  status: StatusCounts;
  passRate: number;
  severity: SeverityCounts;
  durationBuckets: DurationBucket[];
  durationTrend: DurationTrendPoint[];
}
type SeverityKey = keyof SeverityCounts;

const escapeHtml = (text: unknown): string =>
  String(text ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch] as string);

class CustomReporter implements Reporter {
  private testResults: TestData[] = [];
  private fileGroups: Map<string, FileGroup> = new Map();
  private suiteStats: SuiteStats = { total: 0, passed: 0, failed: 0, skipped: 0, flaky: 0 };
  private config!: FullConfig;
  private startTime = new Date();
  private endTime = new Date();
  private outputFile = 'custom-report/index.html';
  private runId = '';
  private testStepsMap = new Map<string, StepData[]>();
  private testStartTimeMap = new Map<string, number>();
  private testStepCounterMap = new Map<string, number>();
  private runningTests = new Map<string, TestData>();
  private totalTests = 0;
  private finished = false;

  onBegin(config: FullConfig, suite: Suite): void {
    this.config = config;
    this.totalTests = suite.allTests().length;
    this.finished = false;
    const now = new Date();
    this.runId = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'), '_',
      String(now.getHours()).padStart(2, '0'),
      String(now.getMinutes()).padStart(2, '0'),
      String(now.getSeconds()).padStart(2, '0'),
    ].join('');
    this.outputFile = path.resolve(__dirname, '..', 'custom-report', `report_${this.runId}.html`);
    this.startTime = now;
    console.log(`\n🎭 PLAYWRIGHT AUTOMATION - REAL-TIME REPORT`);
    console.log(`Started: ${now.toLocaleString()}`);
    console.log(`Total tests: ${suite.allTests().length}`);
    console.log(`Environment: ${process.env.APP_ENV || process.env.TEST_ENV || 'qa'}`);
    this.initializeLiveReport();
  }

  private initializeLiveReport(): void {
    fs.mkdirSync(path.dirname(this.outputFile), { recursive: true });
    for (const folder of ['screenshots', 'videos']) {
      fs.mkdirSync(path.join(path.dirname(this.outputFile), folder), { recursive: true });
    }
    this.updateReportRealTime();
    this.updateHistory();
    console.log(`📡 Real-time report: ${this.outputFile}`);
  }

  onTestBegin(test: TestCase): void {
    this.testStepsMap.set(test.id, []);
    this.testStartTimeMap.set(test.id, Date.now());
    this.testStepCounterMap.set(test.id, 0);

    const describePath: string[] = [];
    let parent: Suite | undefined = test.parent;
    while (parent) {
      if (parent.title) describePath.unshift(parent.title);
      parent = parent.parent;
    }

    this.runningTests.set(test.id, {
      id: test.id,
      title: test.title,
      fullTitle: [...describePath, test.title].join(' > '),
      file: test.location.file,
      describePath,
      location: `${test.location.file}:${test.location.line}`,
      duration: 0,
      status: 'skipped', // Placeholder until the test finishes.
      retry: 0,
      screenshots: [],
      steps: [],
      video: '',
      trace: '',
      tags: test.tags,
      consoleLogs: [],
    });
    console.log(`\n▶️ STARTING: ${test.title}`);
    console.log(`   📁 File: ${path.basename(test.location.file)}`);
    console.log(`   📍 Suite: ${test.parent.title}`);
    this.updateReportRealTime();
  }

  onStepBegin(_test: TestCase, _result: TestResult, step: TestStep): void {
    if (step.category === 'test.step') console.log(`   ⏳ ${step.title}...`);
  }

  onStepEnd(test: TestCase, _result: TestResult, step: TestStep): void {
    if (step.category !== 'test.step') return;
    const stepCounter = this.testStepCounterMap.get(test.id) ?? 0;
    const steps = this.testStepsMap.get(test.id) ?? [];
    const start = new Date(step.startTime).getTime();
    const testStart = this.testStartTimeMap.get(test.id) ?? start;
    const videoStartTime = Math.max(0, start - testStart);

    const stepData: StepData = {
      title: step.title,
      category: step.category,
      duration: step.duration ?? 0,
      status: step.error ? 'failed' : 'passed',
      startTime: new Date(step.startTime).toLocaleTimeString(),
      error: step.error?.message,
      errorStackTrace: step.error?.stack,
      consoleLogs: [],
      stepIndex: stepCounter,
      videoStartTime,
      videoEndTime: videoStartTime + (step.duration ?? 0),
    };
    steps.push(stepData);
    this.testStepsMap.set(test.id, steps);
    this.testStepCounterMap.set(test.id, stepCounter + 1);
    const runningTest = this.runningTests.get(test.id);
    if (runningTest) runningTest.steps = [...steps];
    console.log(`   ${step.error ? '❌' : '✅'} ${step.title} (${step.duration}ms)`);
    this.updateReportRealTime();
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const running = this.runningTests.get(test.id);
    const status = result.status;
    const consoleLogs = [
      ...result.stdout.map((chunk) => chunk.toString()),
      ...result.stderr.map((chunk) => chunk.toString()),
    ];
    const steps = [...(this.testStepsMap.get(test.id) ?? [])];
    const screenshots: TestData['screenshots'] = [];
    let videoPath = '';
    let tracePath = '';

    let attachmentIndex = 0;
    for (const attachment of result.attachments) {
      if (!attachment.path) continue;
      if (attachment.contentType.startsWith('image/') || /screenshot/i.test(attachment.name)) {
        screenshots.push({ name: attachment.name, path: this.saveAttachment(attachment.path, 'screenshots', test.id, result.retry, attachmentIndex++) });
      } else if (attachment.contentType.startsWith('video/') || /video/i.test(attachment.name)) {
        videoPath = this.saveAttachment(attachment.path, 'videos', test.id, result.retry, attachmentIndex++);
      } else if (/trace/i.test(attachment.name)) {
        tracePath = this.saveAttachment(attachment.path, 'traces', test.id, result.retry, attachmentIndex++);
      }
    }

    const fallback: TestData = {
      id: test.id, title: test.title, fullTitle: test.title,
      file: test.location.file, describePath: [],
      location: `${test.location.file}:${test.location.line}`,
      duration: 0, status: 'skipped', retry: 0,
      screenshots: [], steps: [], video: '', trace: '', tags: test.tags, consoleLogs: [],
    };
    const data: TestData = {
      ...(running ?? fallback),
      duration: result.duration,
      status,
      retry: result.retry,
      screenshots,
      steps,
      video: videoPath,
      trace: tracePath,
      error: result.error?.message,
      errorStack: result.error?.stack,
      consoleLogs,
    };
    this.testResults = this.testResults.filter((item) => item.id !== test.id);
    this.testResults.push(data);
    this.runningTests.delete(test.id);
    this.recalculateStats();
    console.log(`   ${status === 'passed' ? '✅' : status === 'skipped' ? '⏭️' : '❌'} RESULT: ${status.toUpperCase()} | Duration: ${this.formatDuration(result.duration)}`);
    if (result.error) console.log(`   ⚠️ Error: ${result.error.message?.slice(0, 120)}`);
    console.log(`   📊 Running total: ✅ ${this.suiteStats.passed} | ❌ ${this.suiteStats.failed} | ⏭️ ${this.suiteStats.skipped}`);
    this.updateReportRealTime();
  }

  async onEnd(result: FullResult): Promise<void> {
    this.endTime = new Date();
    this.finished = true;
    this.recalculateStats();
    this.updateReportRealTime();
    console.log(`\nReport saved: ${this.outputFile}`);
    console.log(`Run result: ${result.status}`);
  }

  private formatDuration(ms: number): string {
    return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(2)}s`;
  }

  private recalculateStats(): void {
    const stats: SuiteStats = { total: 0, passed: 0, failed: 0, skipped: 0, flaky: 0 };
    for (const test of this.testResults) {
      stats.total++;
      if (test.status === 'passed') {
        stats.passed++;
        if (test.retry > 0) stats.flaky++;
      } else if (test.status === 'failed' || test.status === 'timedOut') {
        stats.failed++;
      } else {
        stats.skipped++;
      }
    }
    this.suiteStats = stats;
  }

  private buildFileGroups(tests: TestData[]): void {
    this.fileGroups.clear();
    for (const test of tests) {
      const file = test.file;
      let group = this.fileGroups.get(file);
      if (!group) {
        group = {
          title: path.basename(file), file,
          describes: new Map(),
          stats: { total: 0, passed: 0, failed: 0, skipped: 0 },
        };
        this.fileGroups.set(file, group);
      }
      const key = test.describePath.join(' > ') || 'Tests';
      group.describes.set(key, [...(group.describes.get(key) ?? []), test]);
      group.stats.total++;
      if (test.status === 'passed') group.stats.passed++;
      else if (test.status === 'skipped') group.stats.skipped++;
      else group.stats.failed++;
    }
  }

  private buildChartData(tests: TestData[]): ChartData {
    const status: StatusCounts = {
      passed: 0, failed: 0, skipped: 0, timedOut: 0, broken: 0, unknown: 0,
    };
    const emptySeverity = (): SeverityStatusCounts => ({ passed: 0, failed: 0, skipped: 0, broken: 0 });
    const severity: SeverityCounts = {
      blocker: emptySeverity(), critical: emptySeverity(), normal: emptySeverity(),
      minor: emptySeverity(), trivial: emptySeverity(),
    };
    const durationBuckets: DurationBucket[] = [
      { label: '<1s', count: 0 }, { label: '1–5s', count: 0 },
      { label: '5–15s', count: 0 }, { label: '15s+', count: 0 },
    ];
    const durationTrend: DurationTrendPoint[] = [];
    tests.forEach((test, index) => {
      status[test.status]++;
      const tag = test.tags.find((t) => /^(?:@)?(blocker|critical|normal|minor|trivial)$/i.test(t));
      const severityKey = (tag?.replace(/^@/, '').toLowerCase() || 'normal') as SeverityKey;
      const group = severity[severityKey];
      if (test.status === 'passed') group.passed++;
      else if (test.status === 'skipped') group.skipped++;
      else group.failed++;
      const seconds = test.duration / 1000;
      const bucket = seconds < 1 ? 0 : seconds < 5 ? 1 : seconds < 15 ? 2 : 3;
      durationBuckets[bucket].count++;
      durationTrend.push({ order: index + 1, duration: seconds, title: test.title });
    });
    const done = tests.length - status.skipped;
    return {
      status,
      passRate: done ? Math.round((status.passed / done) * 10000) / 100 : 0,
      severity,
      durationBuckets,
      durationTrend,
    };
  }

  private attachmentUrl(attachmentPath: string): string {
    // Link to local Playwright artifacts using relative, URL-encoded paths.
    const relative = path.relative(path.dirname(this.outputFile), attachmentPath);
    return relative.split(path.sep).map(encodeURIComponent).join('/');
  }

  /** Preserve attachments alongside the report before Playwright cleans its output directory. */
  private saveAttachment(source: string, folder: 'screenshots' | 'videos' | 'traces', testId: string, retry: number, index: number): string {
    const id = createHash('sha256').update(testId).digest('hex').slice(0, 16);
    const directory = path.join(path.dirname(this.outputFile), folder, this.runId, `${id}-${retry}`);
    fs.mkdirSync(directory, { recursive: true });
    const destination = path.join(directory, `${index}-${path.basename(source)}`);
    fs.copyFileSync(source, destination);
    return destination;
  }

  /** List existing timestamped reports, newest first. */
  private updateHistory(): void {
    const directory = path.dirname(this.outputFile);
    const reports = fs.readdirSync(directory)
      .filter((name) => /^report_\d{8}_\d{6}\.html$/.test(name))
      .sort().reverse();
    const links = reports.map((name) => {
      const match = /^report_(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})\.html$/.exec(name)!;
      const label = `${match[1]}-${match[2]}-${match[3]} ${match[4]}:${match[5]}:${match[6]}`;
      return `<li><a href="${encodeURIComponent(name)}">${escapeHtml(label)}</a></li>`;
    }).join('');
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Report history</title>
<style>body{margin:0;background:#eef7f5;color:#172033;font:16px system-ui,sans-serif}header{background:#07876c;color:white;padding:1.5rem;text-align:center}main{max-width:850px;margin:2rem auto;padding:0 1rem}a{color:#175aba}ul{list-style:none;padding:0;background:white;border-radius:10px}li{padding:1rem;border-bottom:1px solid #e5e8ed}</style></head>
<body><header><h1>Report history</h1></header><main><p><a href="index.html">Latest report</a></p><p>Reports are listed newest first.</p><ul>${links || '<li>No reports yet.</li>'}</ul></main></body></html>`;
    fs.writeFileSync(path.join(directory, 'history.html'), html, 'utf8');
  }

  /** Render charts without external assets so the report works as a local HTML file. */
  private renderCharts(charts: ChartData): string {
    const colors: Record<keyof StatusCounts, string> = {
      passed: '#4caf50', failed: '#f4434f', skipped: '#90a4ae',
      timedOut: '#ff7043', broken: '#ffd54f', unknown: '#ab47bc',
    };
    const labels: Record<keyof StatusCounts, string> = {
      passed: 'Passed', failed: 'Failed', skipped: 'Skipped',
      timedOut: 'Timed out', broken: 'Broken', unknown: 'Unknown',
    };
    const entries = Object.keys(colors) as (keyof StatusCounts)[];
    const count = entries.reduce((sum, key) => sum + charts.status[key], 0);
    let offset = 0;
    const segments = entries.map((key) => {
      const percentage = count ? charts.status[key] / count * 100 : 0;
      const segment = `${colors[key]} ${offset}% ${offset + percentage}%`;
      offset += percentage;
      return segment;
    }).join(', ');
    const legend = entries.map((key) => `<span><i style="background:${colors[key]}"></i>${labels[key]} (${charts.status[key]})</span>`).join('');
    const severityKeys = Object.keys(charts.severity) as SeverityKey[];
    const severityMax = Math.max(1, ...severityKeys.map((key) => Object.values(charts.severity[key]).reduce((a, b) => a + b, 0)));
    const severityBars = severityKeys.map((key) => {
      const values = charts.severity[key];
      const bars = (['passed', 'failed', 'skipped', 'broken'] as const).map((status) =>
        `<span class="bar-segment" style="height:${values[status] / severityMax * 100}%;background:${colors[status]}" title="${labels[status]}: ${values[status]}"></span>`).join('');
      return `<div class="bar-column"><div class="bar-stack">${bars}</div><small>${key}</small></div>`;
    }).join('');
    const durationMax = Math.max(1, ...charts.durationBuckets.map((bucket) => bucket.count));
    const durationBars = charts.durationBuckets.map((bucket) =>
      `<div class="bar-column"><div class="bar-stack"><span class="bar-segment duration-bar" style="height:${bucket.count / durationMax * 100}%" title="${bucket.count} tests"></span></div><small>${escapeHtml(bucket.label)} (${bucket.count})</small></div>`).join('');
    const trend = charts.durationTrend;
    const maxDuration = Math.max(1, ...trend.map((point) => point.duration));
    const points = trend.map((point, index) => ({
      x: trend.length === 1 ? 50 : 5 + index * 90 / (trend.length - 1),
      y: 90 - point.duration / maxDuration * 80,
      title: `${point.title}: ${point.duration.toFixed(2)}s`,
    }));
    const line = points.map((point) => `${point.x},${point.y}`).join(' ');
    const circles = points.map((point) => `<circle cx="${point.x}" cy="${point.y}" r="1.3"><title>${escapeHtml(point.title)}</title></circle>`).join('');
    return `<div class="charts">
      <section class="chart"><h2>Status</h2><div class="status-chart"><div class="donut" style="background:${count ? `conic-gradient(${segments})` : '#364052'}"><div><strong>${charts.passRate}%</strong><small>Pass rate</small></div></div><div class="legend">${legend}</div></div></section>
      <section class="chart"><h2>Severity</h2><div class="chart-legend">${(['passed', 'failed', 'skipped', 'broken'] as const).map((key) => `<span><i style="background:${colors[key]}"></i>${labels[key]}</span>`).join('')}</div><div class="bar-chart">${severityBars}</div></section>
      <section class="chart"><h2>Duration</h2><div class="bar-chart duration-chart">${durationBars}</div></section>
      <section class="chart"><h2>Duration trend <small>(seconds by test)</small></h2>${points.length ? `<svg class="trend" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Duration of each completed test"><polyline points="${line}"/>${circles}</svg><p class="chart-note">Maximum: ${maxDuration.toFixed(2)}s · ${points.length} completed test(s)</p>` : '<p class="chart-note">No completed tests yet.</p>'}</section>
    </div>`;
  }

  private updateReportRealTime(): void {
    const tests = [...this.testResults, ...this.runningTests.values()];
    this.buildFileGroups(tests);
    const charts = this.buildChartData(this.testResults);
    const rows = tests.map((test) => {
      const status = this.runningTests.has(test.id) ? 'running' : test.status;
      const artifactLink = (label: string, file: string): string =>
        file ? `<a href="${escapeHtml(this.attachmentUrl(file))}">${label}</a>` : '';
      const attachments = [
        ...test.screenshots.map((s) => artifactLink(`📷 ${escapeHtml(s.name)}`, s.path)),
        artifactLink('🎥 Video', test.video),
        artifactLink('📦 Trace', test.trace),
      ].filter(Boolean).join(' · ');
      const stepRows = test.steps.map((step) =>
        `<li><details class="step"><summary><span class="step-status ${escapeHtml(step.status)}" aria-label="${escapeHtml(step.status)}">${step.status === 'passed' ? '✓' : step.status === 'failed' ? '✕' : '–'}</span><span>${escapeHtml(step.title)}</span><span class="step-result">${escapeHtml(step.status)}</span></summary><div class="step-content"><div class="step-timing"><span>Started: ${escapeHtml(step.startTime)}</span><span>Duration: ${escapeHtml(this.formatDuration(step.duration))}</span></div>${step.error ? `<pre>${escapeHtml(step.errorStackTrace || step.error)}</pre>` : ''}</div></details></li>`
      ).join('');
      return `<tr><td>${escapeHtml(test.fullTitle)}</td><td>${escapeHtml(status)}</td><td>${escapeHtml(this.formatDuration(test.duration))}</td><td>${escapeHtml(test.retry)}</td><td>${attachments}</td></tr>` +
        (stepRows || test.error || test.consoleLogs.length ?
          `<tr class="details"><td colspan="5"><details open><summary>Steps, errors and logs</summary>` +
          (stepRows ? `<ol class="step-list">${stepRows}</ol>` : '') +
          (test.error ? `<pre>${escapeHtml(test.errorStack || test.error)}</pre>` : '') +
          (test.consoleLogs.length ? `<pre>${escapeHtml(test.consoleLogs.join('\n'))}</pre>` : '') +
          `</details></td></tr>` : '');
    }).join('\n');

    const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Playwright Report ${escapeHtml(this.runId)}</title>
<style>
*{box-sizing:border-box}body{font:14px system-ui,sans-serif;margin:0;background:#eef7f5;color:#172033}header{text-align:center;padding:1.4rem;background:linear-gradient(110deg,#07976a,#08776b);color:white}h1{margin:0;font-size:1.8rem}header p{margin:.45rem 0 0;opacity:.85}.container{max-width:1200px;margin:auto;padding:1.5rem}.stats{display:grid;grid-template-columns:repeat(6,1fr);gap:1rem}.stat,.metadata{background:#fff;border-radius:10px;box-shadow:0 2px 5px #102a2a1c}.stat{border-left:3px solid #00a878;padding:1rem}.stat:nth-child(2){border-color:#4caf50}.stat:nth-child(3){border-color:#f4434f}.stat:nth-child(4){border-color:#90a4ae}.stat strong{display:block;font-size:1.8rem}.stat small,.metadata small{color:#667085;text-transform:uppercase;font-size:.68rem;font-weight:700}.metadata{display:flex;gap:1.25rem;flex-wrap:wrap;margin:1.4rem 0;padding:1rem}.metadata strong{margin-left:.35rem}.charts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}.chart{background:#1d202b;color:#f5f6fa;border-radius:9px;min-height:250px;padding:1rem;box-shadow:0 2px 5px #102a2a33}.chart h2{font-size:.95rem;margin:0 0 .8rem}.chart h2 small{font-weight:normal;color:#aab2c2}.status-chart{display:flex;align-items:center;justify-content:space-around;gap:1rem}.donut{width:180px;height:180px;border-radius:50%;display:grid;place-items:center;flex:none}.donut>div{width:72%;height:72%;border-radius:50%;background:#1d202b;display:flex;flex-direction:column;align-items:center;justify-content:center}.donut strong{font-size:1.5rem}.donut small,.chart-note{color:#aab2c2}.legend,.chart-legend{display:flex;gap:.4rem}.legend{flex-direction:column}.chart-legend{justify-content:center;flex-wrap:wrap}.legend span,.chart-legend span{font-size:.72rem;white-space:nowrap}.legend i,.chart-legend i{display:inline-block;width:1.4rem;height:.55rem;margin-right:.35rem}.bar-chart{height:175px;display:flex;align-items:stretch;justify-content:space-around;gap:.4rem;border-bottom:1px solid #536070;margin-top:.8rem}.bar-column{display:flex;flex:1;min-width:0;flex-direction:column;align-items:center;justify-content:end}.bar-stack{height:145px;width:28px;display:flex;flex-direction:column-reverse;justify-content:start}.bar-segment{display:block;width:100%;min-height:0}.bar-column small{font-size:.65rem;color:#aab2c2;white-space:nowrap;margin:.4rem 0}.duration-chart{height:195px}.duration-chart .bar-stack{height:160px}.duration-bar{background:#42a5f5}.trend{width:100%;height:160px;overflow:visible}.trend polyline{fill:none;stroke:#42a5f5;stroke-width:.7}.trend circle{fill:#42a5f5}.chart-note{font-size:.75rem}.results{overflow-x:auto;margin-top:1.5rem}table{border-collapse:collapse;width:100%;background:white}td,th{padding:.85rem;border-bottom:1px solid #e5e8ed;text-align:left;vertical-align:top}th{background:#e2edeb}tr.details td{background:#fbfcfe}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f0f2f5;padding:.8rem}a{color:#175aba}.muted{color:#526071}@media(max-width:800px){.stats{grid-template-columns:repeat(3,1fr)}}@media(max-width:600px){.charts{grid-template-columns:1fr}.stats{grid-template-columns:repeat(2,1fr)}.status-chart{flex-wrap:wrap}}
.step-list{list-style:none;margin:1rem 0 0;padding:0;border:1px solid #e5e8ed;border-radius:8px;overflow:hidden}.step-list li+li{border-top:1px solid #e5e8ed}.step{background:#fff}.step summary{cursor:pointer;display:flex;align-items:center;gap:.65rem;padding:.8rem 1rem}.step summary::before{content:'▸';color:#82909b}.step[open] summary::before{content:'▾'}.step-status{display:inline-grid;place-items:center;border-radius:50%;width:1.5rem;height:1.5rem;flex:none;font-weight:700}.step-status.passed{background:#dcfce7;color:#16834d}.step-status.failed{background:#fee2e2;color:#b91c1c}.step-status.skipped{background:#e5e7eb;color:#475569}.step-result{margin-left:auto;color:#526071;font-size:.8rem}.step-content{background:#f3f6f7;padding:.8rem 1rem .8rem 3.8rem}.step-timing{display:flex;gap:1.5rem;flex-wrap:wrap;color:#526071;font-size:.85rem}
</style>
</head><body><header><h1>🎭 Playwright Automation Test Report</h1><p>Execution insights for your test run</p></header><main class="container"><nav aria-label="Report navigation"><a href="index.html">Latest report</a> · <a href="history.html">Report history</a></nav>
<div class="stats"><div class="stat"><strong>${this.totalTests}</strong><small>Total tests</small></div><div class="stat"><strong>${this.suiteStats.passed}</strong><small>Passed</small></div><div class="stat"><strong>${this.suiteStats.failed}</strong><small>Failed</small></div><div class="stat"><strong>${this.suiteStats.skipped}</strong><small>Skipped</small></div><div class="stat"><strong>${charts.passRate}%</strong><small>Pass rate</small></div><div class="stat"><strong>${this.formatDuration((this.finished ? this.endTime : new Date()).getTime() - this.startTime.getTime())}</strong><small>Duration</small></div></div>
<div class="metadata"><span><small>Environment</small><strong>${escapeHtml(process.env.APP_ENV || process.env.TEST_ENV || 'qa')}</strong></span><span><small>Projects</small><strong>${escapeHtml(this.config.projects.map((project) => project.name).join(', '))}</strong></span><span><small>Platform</small><strong>${escapeHtml(process.platform)}</strong></span><span><small>Workers</small><strong>${this.config.workers}</strong></span><span><small>Run ID</small><strong>${escapeHtml(this.runId)}</strong></span><span><small>Started</small><strong>${escapeHtml(this.startTime.toLocaleString())}</strong></span><span><small>Running</small><strong>${this.runningTests.size}</strong></span><span><small>Flaky</small><strong>${this.suiteStats.flaky}</strong></span></div>
${this.renderCharts(charts)}
<section class="results"><h2>Test results</h2><table><thead><tr><th>Test</th><th>Status</th><th>Duration</th><th>Retry</th><th>Artifacts</th></tr></thead><tbody>${rows || '<tr><td colspan="5">No tests started yet.</td></tr>'}</tbody></table></section>
<p class="muted">This file is updated when tests or explicit test steps finish. Refresh the browser to see updates.</p></main></body></html>`;
    fs.mkdirSync(path.dirname(this.outputFile), { recursive: true });
    fs.writeFileSync(this.outputFile, html, 'utf8');
    fs.writeFileSync(path.join(path.dirname(this.outputFile), 'index.html'), html, 'utf8');
  }
}

export default CustomReporter;
