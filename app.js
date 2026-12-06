'use strict';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

const elements = {
  body: document.body,
  brandHome: $('#brandHome'),
  workspaceTitle: $('#workspaceTitle'),
  languageSelect: $('#languageSelect'),
  fileName: $('#fileName'),
  fileState: $('#fileState'),
  dropZone: $('#dropZone'),
  codeInput: $('#codeInput'),
  lineNumbers: $('#lineNumbers'),
  lineCount: $('#lineCount'),
  scanSweep: $('#scanSweep'),
  scanBtn: $('#scanBtn'),
  scanTopBtn: $('#scanTopBtn'),
  scanTopLabel: $('#scanTopLabel'),
  demoBtn: $('#demoBtn'),
  uploadBtn: $('#uploadBtn'),
  fileInput: $('#fileInput'),
  projectBtn: $('#projectBtn'),
  projectInput: $('#projectInput'),
  projectFileSelect: $('#projectFileSelect'),
  clearBtn: $('#clearBtn'),
  cursorPosition: $('#cursorPosition'),
  analysisState: $('#analysisState'),
  analysisStateText: $('#analysisStateText'),
  radar: $('#radar'),
  scoreNumber: $('#scoreNumber'),
  riskTag: $('#riskTag'),
  scanTime: $('#scanTime'),
  overviewTitle: $('#overviewTitle'),
  overviewCopy: $('#overviewCopy'),
  criticalCount: $('#criticalCount'),
  warningCount: $('#warningCount'),
  lowCount: $('#lowCount'),
  totalCount: $('#totalCount'),
  allFilterCount: $('#allFilterCount'),
  highFilterCount: $('#highFilterCount'),
  mediumFilterCount: $('#mediumFilterCount'),
  lowFilterCount: $('#lowFilterCount'),
  findingsList: $('#findingsList'),
  emptyFindings: $('#emptyFindings'),
  detailEmpty: $('#detailEmpty'),
  detailContent: $('#detailContent'),
  detailRule: $('#detailRule'),
  detailSeverity: $('#detailSeverity'),
  detailConfidence: $('#detailConfidence'),
  detailTitle: $('#detailTitle'),
  detailDescription: $('#detailDescription'),
  detailLocation: $('#detailLocation'),
  detailCategory: $('#detailCategory'),
  detailCwe: $('#detailCwe'),
  detailCode: $('#detailCode'),
  detailFix: $('#detailFix'),
  detailImpact: $('#detailImpact'),
  copyCodeBtn: $('#copyCodeBtn'),
  copyFixBtn: $('#copyFixBtn'),
  resolveBtn: $('#resolveBtn'),
  exportBtn: $('#exportBtn'),
  engineStatus: $('#engineStatus'),
  statusMessage: $('#statusMessage'),
  toast: $('#toast'),
  auxModal: $('#auxModal'),
  auxTitle: $('#auxTitle'),
  auxIndex: $('#auxIndex'),
  auxContent: $('#auxContent'),
  modalCloseBtn: $('#modalCloseBtn'),
  navButtons: $$('.nav-button'),
  filterTabs: $$('.filter-tab'),
};

const state = {
  language: 'javascript',
  findings: [],
  filteredFindings: [],
  selectedId: null,
  filter: 'all',
  isScanning: false,
  scanStartedAt: null,
  toastTimer: null,
  lastScan: null,
  projectFiles: [],
  activeFileIndex: -1,
};

const DEMOS = {
  javascript: [
    'const express = require("express");',
    'const app = express();',
    'const API_KEY = "sk-live-demo-123456789";',
    '',
    'app.get("/user", (req, res) => {',
    '  const id = req.query.id;',
    '  const query = "SELECT * FROM users WHERE id = " + id;',
    '  db.query(query, (err, rows) => {',
    '    if (err) console.log(err);',
    '    document.getElementById("user").innerHTML = JSON.stringify(rows);',
    '  });',
    '});',
    '',
    'function parseConfig(raw) {',
    '  return eval(raw);',
    '}',
    '',
    'async function loadUser(id) {',
    '  const response = await fetch(`/api/users/${id}`);',
    '  const data = response.json();',
    '  if (data.role == "admin") return true;',
    '  return false;',
    '}',
  ].join('\n'),
  python: [
    'API_KEY = "sk-live-demo-123456789"',
    '',
    'def load_user(user_id, options=[]):',
    '    try:',
    '        query = "SELECT * FROM users WHERE id = " + user_id',
    '        return db.query(query)',
    '    except:',
    '        print("request failed")',
    '',
    'def run_command(command):',
    '    subprocess.run(command, shell=True)',
    '',
    'def read_config(path):',
    '    data = open(path).read()',
    '    return data',
  ].join('\n'),
  java: [
    'public class UserService {',
    '  private static final String API_KEY = "sk-live-demo-123456789";',
    '',
    '  public void load(String id) {',
    '    try {',
    '      String query = "SELECT * FROM users WHERE id = " + id;',
    '      db.query(query);',
    '    } catch (Exception e) {}',
    '',
    '    if (id == "admin") {',
    '      grantAccess();',
    '    }',
    '  }',
    '}',
  ].join('\n'),
};

const SEVERITY_META = {
  high: { label: '严重', rank: 0 },
  medium: { label: '警告', rank: 1 },
  low: { label: '建议', rank: 2 },
};

const CATEGORY_META = {
  security: { label: '安全', icon: 'shield' },
  reliability: { label: '可靠性', icon: 'reliability' },
  quality: { label: '质量', icon: 'quality' },
};

function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function normalizeLanguage(value) {
  if (value === 'typescript' || value === 'javascript') return value;
  return ['python', 'java'].includes(value) ? value : 'javascript';
}

function detectLanguage(code) {
  const selected = elements.languageSelect.value;
  if (selected !== 'auto') return normalizeLanguage(selected);
  if (/^\s*(package\s+[\w.]+;|public\s+(class|interface)\s+)/m.test(code)) return 'java';
  if (/^\s*(def\s+\w+\(|from\s+\w+\s+import|import\s+\w+)/m.test(code)) return 'python';
  return 'javascript';
}

function languageTitle(language) {
  if (language === 'python') return 'Python 扫描';
  if (language === 'java') return 'Java 扫描';
  return 'JavaScript / TypeScript 扫描';
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function fileExtension(language) {
  if (language === 'python') return '.py';
  if (language === 'java') return '.java';
  return '.js';
}
function detectLanguageFromPath(path, code, selectedValue = elements.languageSelect.value) {
  if (selectedValue !== 'auto') return normalizeLanguage(selectedValue);
  const extension = String(path || '').split('.').pop()?.toLowerCase();
  if (extension === 'py') return 'python';
  if (extension === 'java') return 'java';
  if (['js', 'jsx', 'ts', 'tsx'].includes(extension)) return 'javascript';
  return detectLanguage(code);
}

function isSupportedProjectFile(path) {
  return /\.(js|jsx|ts|tsx|py|java|txt)$/i.test(String(path || ''));
}

function shouldSkipProjectPath(path) {
  return /(^|\/)(node_modules|\.git|dist|build|coverage|vendor|\.next)(\/|$)/i.test(String(path || ''));
}

function baseName(path) {
  return String(path || '').replaceAll('\\', '/').split('/').filter(Boolean).pop() || String(path || '');
}

function isProjectMode() {
  return state.projectFiles.length > 0;
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('is-visible');
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    elements.toast.classList.remove('is-visible');
  }, 2400);
}

const scanner = window.BugTraceScanner;
if (!scanner) throw new Error('BugTraceScanner is not loaded');
const { RULES, analyze, calculateScore } = scanner;
function countFindings(findings = state.findings) {
  return scanner.countFindings(findings);
}

function categoryIcon(icon) {
  if (icon === 'reliability') {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v5M12 16v5M4.2 7.5l4.3 2.5M15.5 14l4.3 2.5M4.2 16.5l4.3-2.5M15.5 10l4.3-2.5"/><circle cx="12" cy="12" r="3"/></svg>';
  }
  if (icon === 'quality') {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6l-4 6 4 6M16 6l4 6-4 6M13.5 4l-3 16"/></svg>';
  }
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/><path d="M12 8v5M12 16h.01"/></svg>';
}

function resetResults() {
  state.findings = [];
  state.filteredFindings = [];
  state.selectedId = null;
  state.lastScan = null;
  state.filter = 'all';
  elements.filterTabs.forEach((tab) => {
    const active = tab.dataset.filter === 'all';
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  elements.scoreNumber.textContent = '--';
  elements.riskTag.textContent = '等待扫描';
  elements.riskTag.className = 'risk-tag';
  elements.scanTime.textContent = '—';
  elements.overviewTitle.textContent = '代码已就绪，等待检查';
  elements.overviewCopy.textContent = '运行扫描后，这里会汇总安全、可靠性和代码质量风险。';
  elements.criticalCount.textContent = '0';
  elements.warningCount.textContent = '0';
  elements.lowCount.textContent = '0';
  elements.totalCount.textContent = '0';
  elements.allFilterCount.textContent = '0';
  elements.highFilterCount.textContent = '0';
  elements.mediumFilterCount.textContent = '0';
  elements.lowFilterCount.textContent = '0';
  elements.findingsList.innerHTML = '';
  elements.emptyFindings.hidden = false;
  elements.detailEmpty.hidden = false;
  elements.detailContent.hidden = true;
  elements.detailRule.textContent = '—';
}

function renderOverview() {
  const counts = countFindings();
  const score = calculateScore(state.findings);
  const riskClass = score >= 75 ? 'low' : score >= 45 ? 'medium' : 'high';
  const riskText = score >= 75 ? '风险较低' : score >= 45 ? '需要关注' : '高风险';

  elements.scoreNumber.textContent = String(score);
  elements.riskTag.textContent = riskText;
  elements.riskTag.className = `risk-tag is-${riskClass}`;
  elements.criticalCount.textContent = String(counts.high);
  elements.warningCount.textContent = String(counts.medium);
  elements.lowCount.textContent = String(counts.low);
  elements.totalCount.textContent = String(counts.total);
  elements.allFilterCount.textContent = String(counts.total);
  elements.highFilterCount.textContent = String(counts.high);
  elements.mediumFilterCount.textContent = String(counts.medium);
  elements.lowFilterCount.textContent = String(counts.low);

  if (state.lastScan) {
    elements.scanTime.textContent = `${state.lastScan.timeLabel} · ${state.lastScan.duration} ms`;
  }

  if (counts.high > 0) {
    elements.overviewTitle.textContent = `${counts.high} 个高危问题需要优先处理`;
    elements.overviewCopy.textContent = '建议先处理可被外部输入触发的安全风险，再检查异步流程和错误处理。';
  } else if (counts.medium > 0) {
    elements.overviewTitle.textContent = '发现若干可靠性隐患';
    elements.overviewCopy.textContent = '当前没有高危命中，但异常路径和异步边界仍可能在生产环境中制造故障。';
  } else if (counts.low > 0) {
    elements.overviewTitle.textContent = '整体良好，有少量改进建议';
    elements.overviewCopy.textContent = '代码没有触发高危规则，可以按建议逐步收紧类型、比较语义和资源管理。';
  } else {
    elements.overviewTitle.textContent = '扫描完成，没有发现明确问题';
    elements.overviewCopy.textContent = '当前内置规则没有命中。对于复杂项目，下一步可接入语法树和多文件数据流分析。';
  }
}

function renderFindings() {
  const filtered = state.filter === 'all'
    ? state.findings
    : state.findings.filter((finding) => finding.severity === state.filter);

  state.filteredFindings = filtered;
  if (filtered.length && !filtered.some((finding) => finding.id === state.selectedId)) {
    state.selectedId = filtered[0].id;
  }
  if (!filtered.length) state.selectedId = null;

  elements.findingsList.innerHTML = filtered.map((finding) => {
    const category = CATEGORY_META[finding.category];
    const selected = finding.id === state.selectedId;
    const fileMeta = isProjectMode() && finding.file
      ? `<i class="dot"></i><span class="finding-file" title="${escapeHtml(finding.file)}">${escapeHtml(baseName(finding.file))}</span>`
      : '';
    return `
      <button class="finding-card${selected ? ' is-selected' : ''}" type="button" data-id="${finding.id}" data-severity="${finding.severity}" aria-pressed="${selected}">
        <span class="finding-icon">${categoryIcon(category.icon)}</span>
        <span class="finding-main">
          <span class="finding-title-row">
            <span class="finding-title">${escapeHtml(finding.title)}</span>
            <span class="finding-rule">${escapeHtml(finding.ruleId)}</span>
          </span>
          <span class="finding-meta">
            <span>${category.label}</span>
            <i class="dot"></i>
            <span>${SEVERITY_META[finding.severity].label}</span>
            <i class="dot"></i>
            <span>${finding.confidence}</span>
            ${fileMeta}
          </span>
        </span>
        <span class="finding-line">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6l-4 6 4 6M16 6l4 6-4 6"/></svg>
          L${finding.line}:${finding.column}
        </span>
      </button>
    `;
  }).join('');

  elements.emptyFindings.hidden = filtered.length > 0;
  elements.findingsList.hidden = filtered.length === 0;
  renderDetail();
  renderOverview();
}

function renderDetail() {
  const finding = state.findings.find((item) => item.id === state.selectedId);
  if (!finding) {
    elements.detailEmpty.hidden = false;
    elements.detailContent.hidden = true;
    elements.detailRule.textContent = '—';
    return;
  }

  elements.detailEmpty.hidden = true;
  elements.detailContent.hidden = false;
  elements.detailRule.textContent = finding.ruleId;
  elements.detailSeverity.textContent = SEVERITY_META[finding.severity].label;
  elements.detailSeverity.dataset.severity = finding.severity;
  elements.detailConfidence.textContent = finding.confidence;
  elements.detailTitle.textContent = finding.title;
  elements.detailDescription.textContent = finding.description;
  elements.detailLocation.textContent = `${finding.file || elements.fileName.textContent}:${finding.line}:${finding.column}`;
  elements.detailCategory.textContent = CATEGORY_META[finding.category].label;
  elements.detailCwe.textContent = finding.cwe;
  elements.detailCode.textContent = `${finding.line} | ${finding.snippet}`;
  elements.detailFix.textContent = finding.fix || '暂未提供自动修复示例。';
  elements.detailImpact.textContent = finding.impact;

}

function setScanning(isScanning) {
  state.isScanning = isScanning;
  const stage = document.querySelector('.editor-stage');
  stage.classList.toggle('is-scanning', isScanning);
  if (elements.scanBtn) elements.scanBtn.disabled = isScanning;
  elements.scanTopBtn.disabled = isScanning;
  elements.analysisState.classList.toggle('is-running', isScanning);
  elements.analysisStateText.textContent = isScanning ? '分析中' : '已完成';
  elements.engineStatus.textContent = isScanning ? '规则引擎运行中' : '规则引擎就绪';
  if (elements.scanTopLabel) elements.scanTopLabel.textContent = isScanning ? '扫描中…' : '开始扫描';
  if (isScanning) {
    elements.scoreNumber.textContent = '··';
    elements.riskTag.textContent = '正在分析';
    elements.riskTag.className = 'risk-tag';
    elements.overviewTitle.textContent = '正在检查代码结构与危险调用';
    elements.overviewCopy.textContent = '正在匹配安全、可靠性和质量规则，请稍候。';
  }
}

async function scanCode(options = {}) {
  const projectMode = isProjectMode();
  if (projectMode && state.activeFileIndex >= 0) {
    state.projectFiles[state.activeFileIndex].code = elements.codeInput.value;
  }
  if (!projectMode && !elements.codeInput.value.trim()) {
    showToast('先粘贴代码或导入一个文件');
    elements.codeInput.focus();
    return;
  }
  if (state.isScanning) return;

  const targets = projectMode
    ? state.projectFiles.map((file) => ({ ...file }))
    : [{
        path: elements.fileName.textContent,
        code: elements.codeInput.value,
        language: detectLanguage(elements.codeInput.value),
      }];

  const currentLanguage = projectMode
    ? detectLanguageFromPath(targets[state.activeFileIndex]?.path, targets[state.activeFileIndex]?.code)
    : targets[0].language;
  state.language = currentLanguage;
  elements.workspaceTitle.textContent = projectMode
    ? `项目扫描 · ${targets.length} 个文件`
    : languageTitle(currentLanguage);
  setScanning(true);
  state.scanStartedAt = performance.now();
  elements.statusMessage.textContent = projectMode
    ? `正在扫描 ${targets.length} 个项目文件`
    : `扫描 ${elements.fileName.textContent}`;

  await sleep(450);

  try {
    const analysisStartedAt = performance.now();
    const findings = [];

    for (const target of targets) {
      if (!String(target.code || '').trim()) continue;
      const language = detectLanguageFromPath(target.path, target.code, elements.languageSelect.value);
      findings.push(...analyze(target.code, language, { file: target.path }));
    }

    findings.sort((a, b) => {
      const severityDelta = SEVERITY_META[a.severity].rank - SEVERITY_META[b.severity].rank;
      return severityDelta || String(a.file).localeCompare(String(b.file)) || a.line - b.line;
    });

    const duration = Math.max(1, Math.round(performance.now() - analysisStartedAt));
    state.findings = findings;
    state.selectedId = state.findings[0]?.id || null;
    state.lastScan = {
      at: Date.now(),
      duration,
      timeLabel: formatDate(Date.now()),
      score: calculateScore(state.findings),
      counts: countFindings(state.findings),
      file: projectMode ? `${targets.length} 个文件` : elements.fileName.textContent,
      fileCount: projectMode ? targets.length : 1,
      files: projectMode ? targets.map((target) => target.path) : [elements.fileName.textContent],
      language: projectMode ? 'mixed' : currentLanguage,
    };
    elements.fileState.textContent = '已扫描';
    elements.analysisStateText.textContent = '已完成';
    elements.statusMessage.textContent = projectMode
      ? `扫描 ${targets.length} 个文件 · 发现 ${state.findings.length} 个问题 · 用时 ${duration} ms`
      : `发现 ${state.findings.length} 个问题 · 用时 ${duration} ms`;
    setScanning(false);
    renderFindings();
    addHistoryEntry(state.lastScan);
    if (!options.silent) {
      showToast(state.findings.length ? `扫描完成，发现 ${state.findings.length} 个问题` : '扫描完成，没有发现明显问题');
    }
  } catch (error) {
    setScanning(false);
    elements.analysisStateText.textContent = '分析失败';
    elements.statusMessage.textContent = '分析引擎异常';
    showToast(`扫描失败：${error.message}`);
    console.error(error);
  }
}
function updateGutter() {
  const lines = elements.codeInput.value.split('\n').length;
  const numbers = Array.from({ length: lines }, (_, index) => index + 1).join('\n');
  elements.lineNumbers.textContent = numbers;
  elements.lineCount.textContent = `${lines} 行`;
}

function updateCursorPosition() {
  const position = elements.codeInput.selectionStart || 0;
  const before = elements.codeInput.value.slice(0, position);
  const line = before.split('\n').length;
  const lastBreak = before.lastIndexOf('\n');
  const column = position - lastBreak;
  elements.cursorPosition.textContent = `Ln ${line}, Col ${column}`;
}

function loadCode(code, fileName, language, options = {}) {
  if (!options.keepProject) {
    state.projectFiles = [];
    state.activeFileIndex = -1;
    elements.projectFileSelect.hidden = true;
    elements.projectFileSelect.innerHTML = '';
    elements.fileName.hidden = false;
  }
  elements.codeInput.value = code;
  elements.fileName.textContent = fileName;
  elements.fileName.title = fileName;
  elements.fileName.hidden = false;
  elements.fileState.textContent = '待扫描';
  state.language = normalizeLanguage(language);
  if (options.syncSelect !== false) {
    elements.languageSelect.value = options.auto ? 'auto' : state.language;
  }
  elements.workspaceTitle.textContent = languageTitle(state.language);
  updateGutter();
  updateCursorPosition();
  resetResults();
  elements.statusMessage.textContent = `${fileName} 已载入`;
elements.codeInput.setSelectionRange(0, 0);
  elements.codeInput.scrollTop = 0;
  elements.codeInput.scrollLeft = 0;
  elements.lineNumbers.scrollTop = 0;
  requestAnimationFrame(() => {
    elements.codeInput.scrollTop = 0;
    elements.lineNumbers.scrollTop = 0;
  });
  closeDetailPanel();
}

function updateProjectPicker() {
  elements.projectFileSelect.innerHTML = '';
  state.projectFiles.forEach((file, index) => {
    const option = document.createElement('option');
    option.value = String(index);
    option.textContent = file.path;
    elements.projectFileSelect.appendChild(option);
  });
  elements.projectFileSelect.hidden = state.projectFiles.length === 0;
  elements.fileName.hidden = state.projectFiles.length > 0;
}

function loadProjectFile(index, reset = false) {
  const projectFile = state.projectFiles[index];
  if (!projectFile) return;

  if (state.activeFileIndex >= 0 && state.projectFiles[state.activeFileIndex]) {
    state.projectFiles[state.activeFileIndex].code = elements.codeInput.value;
  }

  state.activeFileIndex = index;
  elements.projectFileSelect.value = String(index);
  elements.codeInput.value = projectFile.code;
  elements.fileName.textContent = projectFile.path;
  elements.fileName.title = projectFile.path;
  elements.fileName.hidden = true;
  elements.fileState.textContent = reset ? '待扫描' : elements.fileState.textContent;
  state.language = detectLanguageFromPath(
    projectFile.path,
    projectFile.code,
    elements.languageSelect.value
  );
  elements.workspaceTitle.textContent = `项目扫描 · ${state.projectFiles.length} 个文件`;
  updateGutter();
  updateCursorPosition();
  elements.codeInput.setSelectionRange(0, 0);
  elements.codeInput.scrollTop = 0;
  elements.codeInput.scrollLeft = 0;
  elements.lineNumbers.scrollTop = 0;
  if (reset) resetResults();
  closeDetailPanel();
}

async function handleProjectFiles(fileList) {
  const supportedFiles = Array.from(fileList || [])
    .filter((file) => isSupportedProjectFile(file.webkitRelativePath || file.name))
    .filter((file) => !shouldSkipProjectPath(file.webkitRelativePath || file.name));
  const candidates = supportedFiles.slice(0, 120);
  const skippedByLimit = Math.max(0, supportedFiles.length - candidates.length);

  if (!candidates.length) {
    showToast('没有找到支持的项目文件');
    return;
  }

  const loaded = [];
  let skippedLarge = 0;
  for (const file of candidates) {
    if (file.size > 1024 * 1024) {
      skippedLarge += 1;
      continue;
    }
    const path = (file.webkitRelativePath || file.name).replaceAll('\\', '/');
    const code = await file.text();
    loaded.push({
      path,
      name: baseName(path),
      code,
      language: detectLanguageFromPath(path, code, 'auto'),
    });
  }

  if (!loaded.length) {
    showToast('项目中没有可扫描的小型代码文件');
    return;
  }

  elements.languageSelect.value = 'auto';
  state.projectFiles = loaded;
  state.activeFileIndex = -1;
  updateProjectPicker();
  loadProjectFile(0, true);
  elements.fileState.textContent = '待扫描';
  elements.statusMessage.textContent = `已载入项目 · ${loaded.length} 个文件`;
  const skipped = [];
  if (skippedLarge) skipped.push(`${skippedLarge} 个超大文件`);
  if (skippedByLimit) skipped.push(`${skippedByLimit} 个超出 120 文件上限的文件`);
  showToast(
    skipped.length
      ? `已载入 ${loaded.length} 个文件，跳过 ${skipped.join('、')}`
      : `已载入 ${loaded.length} 个项目文件`
  );
}

function loadDemo(scanAfterLoad = false) {
  const selected = elements.languageSelect.value;
  const language = selected === 'auto' ? state.language : normalizeLanguage(selected);
  loadCode(DEMOS[language], `demo${fileExtension(language)}`, language);
  showToast(`已载入 ${languageTitle(language)} 样例`);
  if (scanAfterLoad) {
    window.setTimeout(() => scanCode({ silent: true }), 180);
  }
}

function clearEditor() {
  state.projectFiles = [];
  state.activeFileIndex = -1;
  elements.projectFileSelect.innerHTML = '';
  elements.projectFileSelect.hidden = true;
  elements.fileName.hidden = false;
  elements.codeInput.value = '';
  elements.fileName.textContent = `untitled${fileExtension(state.language)}`;
  elements.fileName.title = elements.fileName.textContent;
  elements.fileState.textContent = '未保存';
  updateGutter();
  updateCursorPosition();
  resetResults();
  elements.statusMessage.textContent = '等待输入代码';
  elements.codeInput.focus();
}

function syncLanguageFromControl() {
  const selected = elements.languageSelect.value;
  state.language = selected === 'auto' ? detectLanguage(elements.codeInput.value) : normalizeLanguage(selected);
  elements.workspaceTitle.textContent = isProjectMode()
    ? `项目扫描 · ${state.projectFiles.length} 个文件`
    : languageTitle(state.language);
  if (!isProjectMode() && !elements.codeInput.value.trim()) {
    elements.fileName.textContent = `untitled${fileExtension(state.language)}`;
  }
  closeDetailPanel();
}

async function copyText(text, successMessage) {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMessage);
  } catch {
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.style.position = 'fixed';
    helper.style.opacity = '0';
    document.body.appendChild(helper);
    helper.select();
    document.execCommand('copy');
    helper.remove();
    showToast(successMessage);
  }
}

function resolveSelectedFinding() {
  const finding = state.findings.find((item) => item.id === state.selectedId);
  if (!finding) return;
  state.findings = state.findings.filter((item) => item.id !== finding.id);
  state.selectedId = state.findings[0]?.id || null;
  elements.statusMessage.textContent = `已将 ${finding.ruleId} 标记为已处理`;
  renderFindings();
  showToast('已从当前扫描结果中移除');
}

function getHistory() {
  try {
    return JSON.parse(localStorage.getItem('bugtrace-history') || '[]');
  } catch {
    return [];
  }
}

function addHistoryEntry(scan) {
  try {
    const history = getHistory();
    history.unshift({
      at: scan.at,
      file: scan.file,
      language: scan.language,
      score: scan.score,
      total: scan.counts.total,
      high: scan.counts.high,
    });
    localStorage.setItem('bugtrace-history', JSON.stringify(history.slice(0, 12)));
  } catch {
    // Some file-mode browsers disable localStorage; scanning still works.
  }
}

function formatDate(timestamp) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

function openAuxPanel(kind) {
  const history = getHistory();
  elements.auxModal.hidden = false;
  elements.body.style.overflow = 'hidden';

  if (kind === 'history') {
    elements.auxIndex.textContent = 'LOG';
    elements.auxTitle.textContent = '扫描历史';
    const rows = history.length
      ? history.map((item) => `
          <div class="history-item">
            <div>
              <strong>${escapeHtml(item.file)}</strong>
              <span>${formatDate(item.at)} · ${item.total} 个问题 · ${item.high} 个严重</span>
            </div>
            <span class="history-score">${item.score}</span>
          </div>
        `).join('')
      : '<div class="history-item"><div><strong>还没有扫描记录</strong><span>完成一次扫描后，结果会保存在本机浏览器中。</span></div></div>';
    elements.auxContent.innerHTML = `<p class="modal-intro">历史记录只保存在当前浏览器，不会上传。</p><div class="history-list">${rows}</div>`;
  } else {
    elements.auxIndex.textContent = 'RULES';
    elements.auxTitle.textContent = '规则与分析引擎';
    const rules = RULES.map((rule) => `
      <div class="rule-item">
        <div>
          <strong>${rule.id} · ${escapeHtml(rule.title)}</strong>
          <span>${rule.applies.map((language) => languageTitle(language).replace(' 扫描', '')).join(' / ')}</span>
        </div>
        <span class="rule-meta">${SEVERITY_META[rule.severity].label}<br>${rule.cwe}</span>
      </div>
    `).join('');
    elements.auxContent.innerHTML = `
      <p class="modal-intro">当前版本使用内置轻量规则，提供即时、离线、可解释的第一层检查。复杂项目应继续接入成熟分析引擎。</p>
      <div class="engine-grid">
        <div class="engine-item"><div><strong>BugTrace 内置规则</strong><span>当前可用 · 单文件与项目目录启发式扫描</span></div><span class="engine-status ready">就绪</span></div>
        <div class="engine-item"><div><strong>Semgrep</strong><span>候选引擎 · 多语言规则与数据流分析</span></div><span class="engine-status soon">待接入</span></div>
        <div class="engine-item"><div><strong>ESLint</strong><span>候选引擎 · JavaScript / TypeScript 生态规则</span></div><span class="engine-status soon">待接入</span></div>
        <div class="engine-item"><div><strong>Bandit</strong><span>候选引擎 · Python 安全扫描</span></div><span class="engine-status soon">待接入</span></div>
      </div>
      <h3 class="modal-subtitle">内置规则 · ${RULES.length} 条</h3>
      <div class="rule-list">${rules}</div>
    `;
  }

  window.setTimeout(() => elements.modalCloseBtn.focus(), 0);
}

function closeAuxPanel() {
  elements.auxModal.hidden = true;
  elements.body.style.overflow = '';
  elements.navButtons.forEach((button) => button.classList.toggle('is-active', button.dataset.nav === 'scanner'));
}

function closeDetailPanel() {
  document.querySelector('.detail-panel').classList.remove('is-open');
}

function reportMarkdown() {
  if (!state.lastScan) return '';
  const counts = countFindings();
  const findings = state.findings.length
    ? state.findings.map((finding, index) => `
## ${index + 1}. ${finding.title}

- 严重程度：${SEVERITY_META[finding.severity].label}
- 分类：${CATEGORY_META[finding.category].label}
- 位置：${finding.file || state.lastScan.file}:${finding.line}:${finding.column}
- 规则：${finding.ruleId} / ${finding.cwe}

**问题代码**

\`\`\`${finding.language === 'python' ? 'python' : finding.language === 'java' ? 'java' : 'javascript'}
${finding.snippet}
\`\`\`

${finding.description}

**修复建议**

\`\`\`${finding.language === 'python' ? 'python' : finding.language === 'java' ? 'java' : 'javascript'}
${finding.fix}
\`\`\`

${finding.impact}
`).join('\n')
    : '\n没有发现当前规则覆盖的问题。\n';

  const fileCount = state.lastScan.fileCount || 1;
  const scope = fileCount > 1
    ? `${fileCount} 个项目文件`
    : state.lastScan.file;
  const language = state.lastScan.language === 'mixed'
    ? '混合语言'
    : languageTitle(state.lastScan.language).replace(' 扫描', '');
  const fileList = fileCount > 1 && Array.isArray(state.lastScan.files)
    ? `\n- 文件列表：\n${state.lastScan.files.map((file) => `  - ${file}`).join('\n')}`
    : '';

  return `# BugTrace 扫描报告

- 扫描范围：${scope}${fileList}
- 语言：${language}
- 扫描时间：${formatDate(state.lastScan.at)}
- 健康分：${calculateScore(state.findings)}
- 问题统计：${counts.total} 个（严重 ${counts.high} / 警告 ${counts.medium} / 建议 ${counts.low}）

> 本报告由 BugTrace 本地启发式规则生成，适合作为代码审查的第一层线索，不能替代完整测试和人工审计。
${findings}`;
}

function exportReport() {
  const markdown = reportMarkdown();
  if (!markdown) {
    showToast('完成一次扫描后才能导出报告');
    return;
  }
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `bugtrace-report-${new Date().toISOString().slice(0, 10)}.md`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  showToast('报告已导出');
}

async function handleFile(file) {
  if (!file) return;
  if (file.size > 1024 * 1024) {
    showToast('骨架版单个文件限制为 1 MB');
    return;
  }
  const code = await file.text();
  const extension = file.name.split('.').pop()?.toLowerCase();
  let language = state.language;
  if (['py'].includes(extension)) language = 'python';
  else if (['java'].includes(extension)) language = 'java';
  else if (['js', 'jsx', 'ts', 'tsx'].includes(extension)) language = 'javascript';
  else if (elements.languageSelect.value === 'auto') language = detectLanguage(code);

  loadCode(code, file.name, language, { auto: elements.languageSelect.value === 'auto' });
  showToast(`${file.name} 已载入，点击开始扫描`);
}

function bindEvents() {
  if (elements.scanBtn) elements.scanBtn.addEventListener('click', () => scanCode());
  elements.scanTopBtn.addEventListener('click', () => scanCode());
  elements.exportBtn.addEventListener('click', exportReport);
  elements.demoBtn.addEventListener('click', () => loadDemo(true));
  elements.clearBtn.addEventListener('click', clearEditor);
  elements.brandHome.addEventListener('click', () => {
    closeAuxPanel();
    closeDetailPanel();
    elements.codeInput.focus();
  });

  elements.uploadBtn.addEventListener('click', () => elements.fileInput.click());
  elements.fileInput.addEventListener('change', async (event) => {
    await handleFile(event.target.files?.[0]);
    elements.fileInput.value = '';
  });

  if (elements.projectBtn && elements.projectInput) {
    elements.projectBtn.addEventListener('click', () => elements.projectInput.click());
    elements.projectInput.addEventListener('change', async (event) => {
      await handleProjectFiles(event.target.files);
      elements.projectInput.value = '';
    });
  }
  if (elements.projectFileSelect) {
    elements.projectFileSelect.addEventListener('change', (event) => {
      loadProjectFile(Number(event.target.value), false);
    });
  }

  elements.languageSelect.addEventListener('change', syncLanguageFromControl);
  elements.codeInput.addEventListener('input', () => {
    if (isProjectMode() && state.activeFileIndex >= 0) {
      state.projectFiles[state.activeFileIndex].code = elements.codeInput.value;
    }
    if (elements.fileState.textContent !== '未扫描') resetResults();
    elements.fileState.textContent = '未扫描';
    elements.statusMessage.textContent = '代码已修改，建议重新扫描';
    updateGutter();
    updateCursorPosition();
  });
  elements.codeInput.addEventListener('scroll', () => {
    elements.lineNumbers.scrollTop = elements.codeInput.scrollTop;
  });
  elements.codeInput.addEventListener('click', updateCursorPosition);
  elements.codeInput.addEventListener('keyup', updateCursorPosition);
  elements.codeInput.addEventListener('select', updateCursorPosition);
  elements.codeInput.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      scanCode();
    }
  });

  elements.dropZone.addEventListener('dragenter', (event) => {
    event.preventDefault();
    elements.dropZone.classList.add('is-drag-over');
  });
  elements.dropZone.addEventListener('dragover', (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  });
  elements.dropZone.addEventListener('dragleave', (event) => {
    if (!elements.dropZone.contains(event.relatedTarget)) {
      elements.dropZone.classList.remove('is-drag-over');
    }
  });
  elements.dropZone.addEventListener('drop', async (event) => {
    event.preventDefault();
    elements.dropZone.classList.remove('is-drag-over');
    await handleFile(event.dataTransfer.files?.[0]);
  });

  elements.filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.filter = tab.dataset.filter;
      elements.filterTabs.forEach((item) => {
        const active = item === tab;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-selected', String(active));
      });
      state.selectedId = null;
      renderFindings();
    });
  });

  elements.findingsList.addEventListener('click', (event) => {
    const card = event.target.closest('.finding-card');
    if (!card) return;
    const finding = state.findings.find((item) => item.id === card.dataset.id);
    if (isProjectMode() && finding?.file) {
      const fileIndex = state.projectFiles.findIndex((file) => file.path === finding.file);
      if (fileIndex >= 0) loadProjectFile(fileIndex, false);
    }
    state.selectedId = card.dataset.id;
    renderFindings();
  });

  elements.copyCodeBtn.addEventListener('click', () => {
    const finding = state.findings.find((item) => item.id === state.selectedId);
    if (finding) copyText(finding.snippet, '问题代码已复制');
  });
  elements.copyFixBtn.addEventListener('click', () => {
    const finding = state.findings.find((item) => item.id === state.selectedId);
    if (finding) copyText(finding.fix, '修复示例已复制');
  });
  elements.resolveBtn.addEventListener('click', resolveSelectedFinding);

  elements.navButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const target = button.dataset.nav;
      closeDetailPanel();
      elements.navButtons.forEach((item) => item.classList.toggle('is-active', item === button));
      if (target === 'scanner') {
        closeAuxPanel();
        elements.codeInput.focus();
      } else {
        openAuxPanel(target);
      }
    });
  });

  elements.modalCloseBtn.addEventListener('click', closeAuxPanel);
  elements.auxModal.addEventListener('click', (event) => {
    if (event.target === elements.auxModal) closeAuxPanel();
  });

  const detailCloseBtn = document.querySelector('#detailCloseBtn');
  if (detailCloseBtn) detailCloseBtn.addEventListener('click', closeDetailPanel);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!elements.auxModal.hidden) closeAuxPanel();
      else closeDetailPanel();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 1240) closeDetailPanel();
  });
}

let deferredInstallPrompt = null;

function setupPwa() {
  const installButton = elements.installAppBtn;
  const isFileMode = window.location.protocol === 'file:';
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);

  if (isFileMode) {
    if (installButton) installButton.hidden = true;
    return;
  }

  if (installButton) {
    if (isIos && !isStandalone) installButton.hidden = false;

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      deferredInstallPrompt = event;
      installButton.hidden = false;
    });

    installButton.addEventListener('click', async () => {
      if (!deferredInstallPrompt) {
        showToast(isIos ? '在 Safari 中点“分享”，再选“添加到主屏幕”' : '请使用浏览器菜单中的“安装应用”');
        return;
      }
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (choice.outcome === 'accepted') {
        installButton.hidden = true;
        showToast('BugTrace 已安装到设备');
      }
    });

    window.addEventListener('appinstalled', () => {
      installButton.hidden = true;
      showToast('BugTrace 已安装到设备');
    });

    if (isStandalone) installButton.hidden = true;
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        showToast('离线缓存初始化失败，在线扫描仍可使用');
      });
    });
  }

  window.addEventListener('offline', () => showToast('当前处于离线模式，代码扫描仍可使用'));
  window.addEventListener('online', () => showToast('网络已恢复'));
}

function init() {
  setupPwa();
  bindEvents();
  loadCode(DEMOS.javascript, 'demo.js', 'javascript');
  window.setTimeout(() => scanCode({ silent: true }), 420);
}

init();




















