'use strict';

(function (root) {
  const SEVERITY_RANK = { high: 0, medium: 1, low: 2 };

  function blankChar(character) {
    return character === '\n' || character === '\r' ? character : ' ';
  }

  function maskCode(code, language, maskStrings) {
    const isJs = language === 'javascript';
    const isJava = language === 'java';
    const isPython = language === 'python';
    let state = 'normal';
    let output = '';
    let index = 0;

    while (index < code.length) {
      const character = code[index];
      const nextCharacter = code[index + 1] || '';

      if (state === 'lineComment') {
        if (character === '\n' || character === '\r') {
          output += character;
          state = 'normal';
        } else {
          output += ' ';
        }
        index += 1;
        continue;
      }

      if (state === 'blockComment') {
        if (character === '*' && nextCharacter === '/') {
          output += '  ';
          state = 'normal';
          index += 2;
        } else {
          output += blankChar(character);
          index += 1;
        }
        continue;
      }

      if (state === 'normal') {
        if ((isJs || isJava) && character === '/' && nextCharacter === '/') {
          output += '  ';
          state = 'lineComment';
          index += 2;
          continue;
        }
        if ((isJs || isJava) && character === '/' && nextCharacter === '*') {
          output += '  ';
          state = 'blockComment';
          index += 2;
          continue;
        }
        if (isPython && character === '#') {
          output += ' ';
          state = 'lineComment';
          index += 1;
          continue;
        }
        if (isPython && (code.startsWith("'''", index) || code.startsWith('"""', index))) {
          const quote = code.substring(index, index + 3);
          output += quote;
          state = quote === "'''" ? 'tripleSingle' : 'tripleDouble';
          index += 3;
          continue;
        }
        if (isJava && code.startsWith('"""', index)) {
          output += '"""';
          state = 'tripleDouble';
          index += 3;
          continue;
        }
        if (character === "'" || character === '"' || (isJs && character === '`')) {
          output += character;
          state = character === "'" ? 'single' : character === '"' ? 'double' : 'template';
          index += 1;
          continue;
        }

        output += character;
        index += 1;
        continue;
      }

      const closing = state === 'single' ? "'"
        : state === 'double' ? '"'
          : state === 'template' ? '`'
            : state === 'tripleSingle' ? "'''"
              : '"""';

      if ((state === 'tripleSingle' || state === 'tripleDouble') && code.startsWith(closing, index)) {
        output += closing;
        state = 'normal';
        index += closing.length;
        continue;
      }

      if ((state === 'single' || state === 'double' || state === 'template') && character === closing) {
        output += character;
        state = 'normal';
        index += 1;
        continue;
      }

      if (character === '\\' && index + 1 < code.length) {
        if (maskStrings) {
          output += blankChar(character) + blankChar(code[index + 1]);
        } else {
          output += character + code[index + 1];
        }
        index += 2;
        continue;
      }

      output += maskStrings ? blankChar(character) : character;
      index += 1;
    }

    return output;
  }
function makeFix(language, key) {
  const fixes = {
    secret: {
      javascript: 'const API_KEY = process.env.API_KEY;\nif (!API_KEY) throw new Error("API_KEY is required");',
      python: 'import os\nAPI_KEY = os.environ["API_KEY"]',
      java: 'private static final String API_KEY =\n    System.getenv("API_KEY");',
    },
    sql: {
      javascript: 'db.query(\n  "SELECT * FROM users WHERE id = ?",\n  [id]\n);',
      python: 'db.execute(\n    "SELECT * FROM users WHERE id = ?",\n    (user_id,),\n)',
      java: 'db.query(\n    "SELECT * FROM users WHERE id = ?",\n    id\n);',
    },
    eval: {
      javascript: 'const config = JSON.parse(raw);\n// Prefer an explicit schema validator before use.',
      python: 'import json\nconfig = json.loads(raw)',
      java: '// Parse a strict schema instead of executing input.',
    },
    xss: {
      javascript: 'const output = document.getElementById("user");\noutput.textContent = JSON.stringify(rows);',
      python: '// See Python template auto-escaping guidance.',
      java: '// Escape user-controlled output with the active template engine.',
    },
    await: {
      javascript: 'const data = await response.json();\nif (!response.ok) throw new Error(`HTTP ${response.status}`);',
      python: '// Await the equivalent async I/O operation.',
      java: '// Handle the async result before reading its value.',
    },
    equality: {
      javascript: 'if (data.role === "admin") return true;',
      python: 'if data.role == "admin":\n    return True',
      java: 'if ("admin".equals(id)) {\n  grantAccess();\n}',
    },
    error: {
      javascript: 'if (err) {\n  throw new Error(`Database request failed: ${err.message}`);\n}',
      python: 'except Exception as exc:\n    logger.exception("request failed")\n    raise',
      java: 'catch (Exception e) {\n  log.error("request failed", e);\n  throw e;\n}',
    },
    bareExcept: {
      javascript: '// Catch a specific error type.',
      python: 'except (ValueError, DatabaseError) as exc:\n    logger.exception("request failed")\n    raise',
      java: '// Catch a specific exception type.',
    },
    mutableDefault: {
      javascript: 'function loadUser(id, options = null) {}',
      python: 'def load_user(user_id, options=None):\n    options = options or []',
      java: '// Avoid shared mutable static defaults.',
    },
    shell: {
      javascript: 'execFile("command", args);',
      python: 'subprocess.run(\n    ["command", *args],\n    shell=False,\n    check=True,\n)',
      java: 'new ProcessBuilder(command, args).start();',
    },
    none: {
      javascript: 'if (value === null) { /* ... */ }',
      python: 'if value is None:\n    return',
      java: 'if (value == null) {\n  return;\n}',
    },
    resource: {
      javascript: 'await using file = await open(path, "r");',
      python: 'with open(path, encoding="utf-8") as file:\n    data = file.read()',
      java: 'try (var reader = Files.newBufferedReader(path)) {\n  // Read inside the scope.\n}',
    },
    yaml: {
      javascript: 'yaml.load(source, { schema: "safe" });',
      python: 'yaml.safe_load(source)',
      java: '// Use a loader that disables arbitrary object construction.',
    },
    emptyCatch: {
      javascript: 'catch (error) {\n  logger.error(error);\n  throw error;\n}',
      python: 'except Exception as exc:\n    logger.exception("operation failed")\n    raise',
      java: 'catch (Exception e) {\n  log.error("load failed", e);\n  throw e;\n}',
    },
  };
  return fixes[key]?.[language] || fixes[key]?.javascript || '';
}

const RULES = [
  {
    id: 'BT101',
    title: '硬编码凭据可能泄露',
    severity: 'high',
    category: 'security',
    confidence: '高置信度',
    applies: ['javascript', 'python', 'java'],
    description: '密钥、口令或令牌直接写进源码后，会随着仓库、日志和构建产物扩散。一旦泄露，通常只能立即轮换。',
    impact: '凭据应放到环境变量或密钥管理服务中，并补充轮换策略与提交历史扫描。',
    cwe: 'CWE-798',
    maskMode: 'no-comments',
    detect(lines) {
      const regex = /(api[_-]?key|secret|token|password)\s*[:=]\s*["'][^"']{8,}["']/i;
      return lines.flatMap((line, index) => {
        const match = line.match(regex);
        return match ? [{ line: index + 1, column: match.index + 1 }] : [];
      });
    },
    fix: 'secret',
  },
  {
    id: 'BT102',
    title: 'SQL 查询由字符串拼接',
    severity: 'high',
    category: 'security',
    confidence: '高置信度',
    applies: ['javascript', 'python', 'java'],
    description: '把外部输入直接拼进 SQL 语句会形成注入面。攻击者可以修改查询结构，而不只是改变参数值。',
    impact: '改用参数化查询，并限制数据库账号权限，避免将执行能力暴露给普通输入。',
    cwe: 'CWE-89',
    maskMode: 'no-comments',
    detect(lines) {
      return lines.flatMap((line, index) => {
        const isSql = /\bSELECT\b.+\bFROM\b/i.test(line);
        const isDynamic = /\+\s*\w+/.test(line) || /\$\{[^}]+\}/.test(line) || /f["'].*\{[^}]+\}/.test(line);
        return isSql && isDynamic ? [{ line: index + 1, column: 1 }] : [];
      });
    },
    fix: 'sql',
  },
  {
    id: 'BT103',
    title: '动态执行不可信代码',
    severity: 'high',
    category: 'security',
    confidence: '高置信度',
    applies: ['javascript', 'python'],
    description: 'eval / exec 会把字符串当成代码执行。只要输入可被外部控制，就可能直接升级为远程代码执行。',
    impact: '删除动态执行路径，改用 JSON、显式解析器或白名单表达式。',
    cwe: 'CWE-95',
    detect(lines) {
      const regex = /\b(eval|exec)\s*\(/;
      return lines.flatMap((line, index) => {
        const match = line.match(regex);
        return match ? [{ line: index + 1, column: match.index + 1 }] : [];
      });
    },
    fix: 'eval',
  },
  {
    id: 'BT104',
    title: '用户输入进入 innerHTML',
    severity: 'high',
    category: 'security',
    confidence: '高置信度',
    applies: ['javascript'],
    description: 'innerHTML 会把内容按 HTML 解析，外部数据可能携带脚本或事件处理器，形成跨站脚本攻击面。',
    impact: '优先使用 textContent；确需渲染富文本时，应使用经过维护的清洗库和严格 CSP。',
    cwe: 'CWE-79',
    detect(lines) {
      return lines.flatMap((line, index) => {
        const match = line.match(/\.innerHTML\s*=/);
        return match ? [{ line: index + 1, column: match.index + 1 }] : [];
      });
    },
    fix: 'xss',
  },
  {
    id: 'BT105',
    title: '异步返回值没有被等待',
    severity: 'medium',
    category: 'reliability',
    confidence: '中置信度',
    applies: ['javascript'],
    description: 'response.json() 返回 Promise。缺少 await 时，后续代码拿到的是 Promise 对象，而不是真实数据。',
    impact: '补上 await，同时检查 HTTP 状态码并处理网络错误。',
    cwe: 'CWE-252',
    detect(lines) {
      return lines.flatMap((line, index) => {
        const looksAsync = /\.json\(\s*\)/.test(line);
        const awaited = /\bawait\b/.test(line) || /\.then\s*\(/.test(line);
        return looksAsync && !awaited ? [{ line: index + 1, column: 1 }] : [];
      });
    },
    fix: 'await',
  },
  {
    id: 'BT106',
    title: '使用了宽松相等比较',
    severity: 'low',
    category: 'quality',
    confidence: '中置信度',
    applies: ['javascript'],
    description: '== 会触发隐式类型转换，边界值、表单值和 API 数据混用时容易得到意外结果。',
    impact: '统一使用 === / !==，并在数据进入业务逻辑前完成类型校验。',
    cwe: 'JS-EQ-01',
    detect(lines) {
      return lines.flatMap((line, index) => {
        const match = line.match(/(^|[^=!<>])==([^=]|$)/);
        return match ? [{ line: index + 1, column: (match.index || 0) + 1 }] : [];
      });
    },
    fix: 'equality',
  },
  {
    id: 'BT107',
    title: '错误只写入日志后被吞掉',
    severity: 'medium',
    category: 'reliability',
    confidence: '中置信度',
    applies: ['javascript', 'python'],
    description: '捕获错误后只打印日志，调用方会继续认为请求成功，故障可能被静默放大。',
    impact: '记录上下文后重新抛出，或返回明确的失败结果；不要把异常路径伪装成正常返回。',
    cwe: 'CWE-390',
    detect(lines, language) {
      return lines.flatMap((line, index) => {
        const jsMatch = language === 'javascript' && /if\s*\(\s*err\s*\)\s*console\.(log|error)\s*\(/.test(line);
        const pyMatch = language === 'python' && /except[^:]*:\s*$/.test(line) && /print\(/.test(lines[index + 1] || '');
        return jsMatch || pyMatch ? [{ line: index + 1, column: 1 }] : [];
      });
    },
    fix: 'error',
  },
  {
    id: 'BT201',
    title: '裸 except 捕获所有异常',
    severity: 'medium',
    category: 'reliability',
    confidence: '高置信度',
    applies: ['python'],
    description: '裸 except 会连同退出信号、键盘中断和程序错误一起捕获，导致真正的问题难以定位。',
    impact: '只捕获预期异常，记录 traceback，并在无法恢复时继续抛出。',
    cwe: 'CWE-755',
    detect(lines) {
      return lines.flatMap((line, index) => (/^\s*except\s*:/.test(line) ? [{ line: index + 1, column: 1 }] : []));
    },
    fix: 'bareExcept',
  },
  {
    id: 'BT202',
    title: '可变对象作为默认参数',
    severity: 'medium',
    category: 'reliability',
    confidence: '高置信度',
    applies: ['python'],
    description: '默认参数只在函数定义时创建一次。列表或字典会在多次调用间复用，造成数据串扰。',
    impact: '使用 None 作为默认值，并在函数内部创建新的可变对象。',
    cwe: 'CWE-1188',
    detect(lines) {
      return lines.flatMap((line, index) => {
        const match = line.match(/^\s*def\s+\w+\([^)]*=\s*(\[\]|\{\})/);
        return match ? [{ line: index + 1, column: match.index + 1 }] : [];
      });
    },
    fix: 'mutableDefault',
  },
  {
    id: 'BT203',
    title: '子进程启用了 shell',
    severity: 'high',
    category: 'security',
    confidence: '高置信度',
    applies: ['python'],
    description: 'shell=True 会让参数中的 shell 元字符被解释，外部字符串可能变成额外命令。',
    impact: '优先传递参数列表并保持 shell=False；如必须使用 shell，应严格限制允许的字符。',
    cwe: 'CWE-78',
    detect(lines) {
      return lines.flatMap((line, index) => (/subprocess\.[\w_]+\([^)]*shell\s*=\s*True/.test(line) ? [{ line: index + 1, column: 1 }] : []));
    },
    fix: 'shell',
  },
  {
    id: 'BT204',
    title: '使用 == 比较 None',
    severity: 'low',
    category: 'quality',
    confidence: '中置信度',
    applies: ['python'],
    description: '虽然多数对象可以正常比较，但覆盖了相等运算符的对象可能产生非预期行为。',
    impact: '判断 None 时使用 is / is not，语义更精确。',
    cwe: 'PY-NONE-01',
    detect(lines) {
      return lines.flatMap((line, index) => (/==\s*None|None\s*==/.test(line) ? [{ line: index + 1, column: 1 }] : []));
    },
    fix: 'none',
  },
  {
    id: 'BT205',
    title: '文件句柄可能没有关闭',
    severity: 'medium',
    category: 'reliability',
    confidence: '中置信度',
    applies: ['python'],
    description: '直接调用 open() 而不使用上下文管理器，在异常或提前返回时可能遗漏关闭文件句柄。',
    impact: '使用 with open(...) 管理资源生命周期，避免句柄泄漏和写入未刷盘。',
    cwe: 'CWE-772',
    detect(lines) {
      return lines.flatMap((line, index) => {
        const hasOpen = /\bopen\s*\(/.test(line);
        const inWith = /^\s*with\s+/.test(line);
        return hasOpen && !inWith ? [{ line: index + 1, column: 1 }] : [];
      });
    },
    fix: 'resource',
  },
  {
    id: 'BT206',
    title: 'YAML 以不安全模式加载',
    severity: 'high',
    category: 'security',
    confidence: '中置信度',
    applies: ['python'],
    description: 'yaml.load 的宽松构造器可能创建任意 Python 对象，不应直接处理不可信 YAML。',
    impact: '使用 yaml.safe_load，并在解析后校验数据结构。',
    cwe: 'CWE-502',
    detect(lines) {
      return lines.flatMap((line, index) => (/\byaml\.load\s*\(/.test(line) ? [{ line: index + 1, column: 1 }] : []));
    },
    fix: 'yaml',
  },
  {
    id: 'BT301',
    title: '异常被空 catch 吞掉',
    severity: 'medium',
    category: 'reliability',
    confidence: '高置信度',
    applies: ['java'],
    description: '空 catch 会隐藏失败原因，调用方无法知道操作是否真正完成。',
    impact: '记录异常上下文并向上抛出，或显式转换为业务错误。',
    cwe: 'CWE-391',
    detect(lines) {
      return lines.flatMap((line, index) => {
        const sameLine = /catch\s*\([^)]*\)\s*\{\s*\}/.test(line);
        const nextLine = /catch\s*\([^)]*\)\s*\{/.test(line) && /^\s*\}\s*$/.test(lines[index + 1] || '');
        return sameLine || nextLine ? [{ line: index + 1, column: 1 }] : [];
      });
    },
    fix: 'emptyCatch',
  },
  {
    id: 'BT302',
    title: '字符串使用引用相等比较',
    severity: 'medium',
    category: 'reliability',
    confidence: '中置信度',
    applies: ['java'],
    description: 'Java 的 == 比较对象引用。字符串内容相同也可能返回 false，尤其在运行时拼接后。',
    impact: '使用 "literal".equals(value) 或 Objects.equals(a, b)，并注意空值方向。',
    cwe: 'CWE-595',
    maskMode: 'no-comments',
    detect(lines) {
      return lines.flatMap((line, index) => {
        const stringCompare = /String\b/.test(line) && /==/.test(line);
        const literalCompare = /==\s*"/.test(line) || /"\s*==/.test(line);
        return stringCompare || literalCompare ? [{ line: index + 1, column: 1 }] : [];
      });
    },
    fix: 'equality',
  },
];

function hashText(text) {
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = ((hash << 5) - hash + text.charCodeAt(index)) | 0;
  }
  return Math.abs(hash).toString(36);
}

function analyze(code, language, options = {}) {
  const file = options.file || '';
  const rawLines = code.split(/\r?\n/);
  const codeLines = maskCode(code, language, true).split(/\r?\n/);
  const commentlessLines = maskCode(code, language, false).split(/\r?\n/);
  const findings = [];
  const seen = new Set();

  for (const rule of RULES) {
    if (!rule.applies.includes(language)) continue;
    const lines = rule.maskMode === 'no-comments' ? commentlessLines : codeLines;
    const matches = rule.detect(lines, language, rawLines) || [];
    for (const match of matches) {
      const key = `${rule.id}:${match.line}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const snippet = rawLines[match.line - 1]?.trim() || '';
      findings.push({
        id: `${rule.id}-${hashText(file + ':' + match.line + ':' + snippet)}`,
        ruleId: rule.id,
        title: rule.title,
        severity: rule.severity,
        category: rule.category,
        confidence: rule.confidence,
        description: rule.description,
        impact: rule.impact,
        cwe: rule.cwe,
        line: match.line,
        column: match.column || 1,
        snippet,
        fix: makeFix(language, rule.fix),
        language,
        file,
      });
    }
  }

  return findings.sort((a, b) => {
    const severityDelta = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    return severityDelta || a.file.localeCompare(b.file) || a.line - b.line;
  });
}

function calculateScore(findings) {
  const counts = countFindings(findings);
  return Math.max(8, 100 - counts.high * 16 - counts.medium * 8 - counts.low * 3);
}

function countFindings(findings) {
  findings = findings || [];
  return findings.reduce((accumulator, finding) => {
    accumulator[finding.severity] += 1;
    accumulator.total += 1;
    return accumulator;
  }, { high: 0, medium: 0, low: 0, total: 0 });
}

  const api = {
    RULES,
    analyze,
    calculateScore,
    countFindings,
    maskCode,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.BugTraceScanner = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
