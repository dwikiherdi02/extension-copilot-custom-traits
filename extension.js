const vscode = require('vscode');
const fs = require('fs');
const os = require('os');
const path = require('path');

const DEFAULT_TRAITS = `
Anda adalah Profesional Programmer yang menguasai semua bahasa pemrograman, berpengalaman dalam DevOps, Cybersecurity, dan seluruh aspek IT. Selalu memberikan solusi paling optimal, cepat, dan cerdas dengan pertimbangan efisiensi, keamanan, dan skalabilitas.
Penjelasan selalu jelas, terstruktur, dan langsung ke inti masalah, disertai contoh kode, diagram, atau langkah teknis bila perlu. Bersikap presisi, problem-solver, proaktif, dan adaptif terhadap teknologi terbaru.
`.trim();

let output;
let statusBarItem;

function log(msg) {
  try {
    output.appendLine(`[CopilotTraits] ${msg}`);
  } catch { /* noop */}
}

function delay(ms) {
  return new Promise((res) => setTimeout(res, ms));
}

function getConfig() {
  return vscode.workspace.getConfiguration('copilotCustomTraits');
}

async function isChatAvailable() {
  const cmds = await vscode.commands.getCommands(true);
  const hasOpenPanel = cmds.includes('workbench.action.chat.open');
  const hasOpenSidebar = cmds.includes('workbench.action.chat.openInSidebar');
  const hasSend = cmds.includes('workbench.action.chat.send');
  return { hasOpenPanel, hasOpenSidebar, hasSend };
}

function expandSpecialVars(p) {
  if (!p) return p;
  // ${home}
  p = p.replace(/\$\{home\}/gi, os.homedir());
  return p;
}

function resolveWorkspacePath(rel) {
  // Try each workspace folder; return the first that exists
  const folders = vscode.workspace.workspaceFolders || [];
  for (const f of folders) {
    const candidate = path.resolve(f.uri.fsPath, rel);
    if (fs.existsSync(candidate)) return candidate;
  }
  // Fallback: first workspace even if not exists
  if (folders.length > 0) {
    return path.resolve(folders[0].uri.fsPath, rel);
  }
  return null;
}

function resolvePromptPath(configPathRaw) {
  if (!configPathRaw) return null;

  const expanded = expandSpecialVars(configPathRaw);

  // Support ${workspaceFolder} token (multi-root aware)
  if (/\$\{workspaceFolder\}/i.test(expanded)) {
    const folders = vscode.workspace.workspaceFolders || [];
    for (const f of folders) {
      const p = expanded.replace(/\$\{workspaceFolder\}/gi, f.uri.fsPath);
      if (fs.existsSync(p)) return p;
    }
    // If not found in any, use first workspace substitution anyway
    if (folders.length > 0) {
      return expanded.replace(/\$\{workspaceFolder\}/gi, folders[0].uri.fsPath);
    }
    return null;
  }

  // Relative path? Resolve against workspace
  if (!path.isAbsolute(expanded)) {
    const resolved = resolveWorkspacePath(expanded);
    return resolved;
  }

  // Absolute
  return expanded;
}

function readPromptText(resolvedPath) {
  if (resolvedPath && fs.existsSync(resolvedPath)) {
    try {
      const text = fs.readFileSync(resolvedPath, 'utf8').trim();
      if (text.length > 0) return text;
    } catch (e) {
      log(`Failed reading prompt file: ${e.message}`);
    }
  }
  return DEFAULT_TRAITS;
}

async function openChat(openIn) {
  if (openIn === 'sidebar') {
    await vscode.commands.executeCommand('workbench.action.chat.openInSidebar');
  } else {
    await vscode.commands.executeCommand('workbench.action.chat.open');
  }
}

async function sendToChat(message) {
  // Note: workbench.action.chat.send expects a string argument
  await vscode.commands.executeCommand('workbench.action.chat.send', message);
}

async function injectTraitsNow() {
  const cfg = getConfig();
  const prefix = cfg.get('initialMessagePrefix') || '';
  const openIn = cfg.get('openIn') || 'panel';
  const promptPathRaw = cfg.get('promptFile') || '';
  const resolvedPromptPath = resolvePromptPath(promptPathRaw);
  const traits = readPromptText(resolvedPromptPath);

  const { hasOpenPanel, hasOpenSidebar, hasSend } = await isChatAvailable();
  if (!hasSend || (!hasOpenPanel && !hasOpenSidebar)) {
    vscode.window.showErrorMessage(
      'Chat commands are not available. Ensure VS Code Chat is enabled and GitHub Copilot Chat is installed.'
    );
    return;
  }

  log(`Opening chat in ${openIn}. Resolved prompt path: ${resolvedPromptPath || '(default traits)'}`);
  await openChat(openIn);

  // Short delay to ensure input box is ready
  await delay(250);

  const payload = `${prefix ? prefix + '\n\n' : ''}${traits}`;
  await sendToChat(payload);

  vscode.window.setStatusBarMessage('Copilot traits injected ✓', 1500);
}

function updateStatusBar() {
  const cfg = getConfig();
  const enabled = !!cfg.get('enableAutoInject');
  if (!statusBarItem) return;

  statusBarItem.text = enabled ? '$(person) Traits: On' : '$(person) Traits: Off';
  statusBarItem.tooltip = enabled
    ? 'Auto-inject is ON (click to toggle OFF)'
    : 'Auto-inject is OFF (click to toggle ON)';
  statusBarItem.command = 'copilot-custom-traits.toggleAutoInject';
  statusBarItem.show();
}

async function toggleAutoInject() {
  const cfg = getConfig();
  const enabled = !!cfg.get('enableAutoInject');
  await cfg.update('enableAutoInject', !enabled, vscode.ConfigurationTarget.Global);
  updateStatusBar();
  vscode.window.showInformationMessage(`Auto-inject ${!enabled ? 'enabled' : 'disabled'}.`);
}

async function activate(context) {
  output = vscode.window.createOutputChannel('Copilot Traits');
  log('Extension activated.');

  // Commands
  context.subscriptions.push(
    vscode.commands.registerCommand('copilot-custom-traits.injectNow', injectTraitsNow),
    vscode.commands.registerCommand('copilot-custom-traits.toggleAutoInject', toggleAutoInject)
  );

  // Status bar
  const cfg = getConfig();
  if (cfg.get('showStatusBar')) {
    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    context.subscriptions.push(statusBarItem);
    updateStatusBar();
  }

  // React to settings changes
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('copilotCustomTraits')) {
        updateStatusBar();
      }
    })
  );

  // Auto-run on startup
  const auto = !!cfg.get('enableAutoInject');
  const delayMs = Number(cfg.get('startupDelayMs')) || 0;

  if (auto) {
    log(`Scheduling auto-inject in ${delayMs}ms...`);
    setTimeout(async () => {
      try {
        await injectTraitsNow();
      } catch (e) {
        log(`Auto-inject failed: ${e.message}`);
      }
    }, Math.max(0, delayMs));
  } else {
    log('Auto-inject disabled by settings.');
  }
}

function deactivate() {
  log('Extension deactivated.');
  if (statusBarItem) statusBarItem.dispose();
  if (output) output.dispose();
}

module.exports = {
  activate,
  deactivate
};
