const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');

test('overview polish is for the live contributor workspace, not support, sandbox or V2', () => {
  const entry = read('workspace.html');
  const condition = entry.match(/const hasDashboardSwitch=([^;]+);/);
  assert.ok(condition);
  assert.match(entry, /if\(hasDashboardSwitch\)\{[\s\S]+workspace-dashboard-layout\.js/);
  assert.match(entry, /dashboardLayoutKey\+=':'\+userId/);
  assert.match(entry, /localStorage\.getItem\(dashboardLayoutKey\)==='classic'/);
  const enabled = new Function('validImpersonation', 'validSandbox', 'location', 'return ' + condition[1]);
  for (const url of ['/workspace','/workspace/activity','/workspace/assignments']) {
    assert.ok(enabled(false, false, {pathname: url}));
    assert.ok(!enabled(true, false, {pathname: url}));
    assert.ok(!enabled(false, true, {pathname: url}));
  }
  assert.ok(!enabled(false, false, {pathname: '/workspace-v2/'}));
});

test('overview links use existing routes and overview data retains its original DOM targets', () => {
  const html = read('workspace-core.html');
  assert.match(html, /data-view-link="assignments" href="#assignments">Assignments/);
  assert.match(html, /data-view-link="activity" href="#activity">Activity/);
  for (const id of ['workspaceMain','balance','activeCount','week','weekTasks','overviewTasks','overviewActivity','readyTasks','activityFull']) {
    assert.equal(html.split('id="' + id + '"').length - 1, 1, id);
  }
  assert.match(html, /dashboardSkip\?\.addEventListener\('click',e=>\{e\.preventDefault\(\);\$\('workspaceMain'\)\.focus\(\)/);
});

test('the new overview preserves project-first navigation for other modes', () => {
  const hub = read('workspace-project-hub.js');
  assert.match(hub, /if\(document\.body\.classList\.contains\('ac-contributor-dashboard'\)&&summary\)summary\.after\(home\);\s*else overview\.insertBefore\(home,overview\.firstElementChild\)/);
  assert.match(read('workspace-project-hub.css'), /body:not\(\.ac-contributor-dashboard\) #view-overview>\.quick-stats/);
});

test('layout switch is reversible without replacing or navigating the existing overview', () => {
  const vm = require('node:vm');
  const key = 'adatacore-dashboard-layout:contributor-1';
  const flags = new Set(['ac-contributor-dashboard']);
  const listeners = new Map();
  const saved = new Map();
  const projects = {};
  const summary = {};
  const overview = {
    firstElementChild: summary,
    querySelector: () => summary,
    prepend(el) { this.firstElementChild = el; summary.nextElementSibling = null; }
  };
  projects.parentElement = overview;
  summary.nextElementSibling = projects;
  summary.after = el => { summary.nextElementSibling = el; overview.firstElementChild = summary; };
  const toggle = {hidden: true, addEventListener: (_name, callback) => listeners.set('click', callback)};
  const status = {hidden: true};
  const body = {
    dataset: {dashboardLayoutKey: key},
    classList: {contains: flags.has.bind(flags), toggle: (flag, value) => value ? flags.add(flag) : flags.delete(flag)}
  };
  vm.runInNewContext(read('workspace-dashboard-layout.js'), {
    document: {body, getElementById: id => ({
      dashboardLayoutToggle: toggle, dashboardLayoutStatus: status, 'view-overview': overview, acHomeProjects: projects
    })[id]},
    localStorage: {setItem: (name, value) => saved.set(name, value)},
    window: {addEventListener: (name, callback) => listeners.set(name, callback)}
  });
  assert.equal(toggle.textContent, 'Switch to classic dashboard');
  assert.equal(toggle.hidden, false);
  listeners.get('click')();
  assert.equal(toggle.textContent, 'Switch to new dashboard');
  assert.equal(status.textContent, 'Classic dashboard enabled.');
  assert.equal(saved.get(key), 'classic');
  assert.equal(overview.firstElementChild, projects);
  listeners.get('storage')({key: 'another-user', newValue: 'new'});
  assert.equal(flags.has('ac-contributor-dashboard'), false);
  listeners.get('click')();
  assert.equal(saved.get(key), 'new');
  assert.equal(summary.nextElementSibling, projects);
  assert.equal(toggle.textContent, 'Switch to classic dashboard');
});

test('the new Overview is a compact project index, not a duplicate of the other tabs', () => {
  const html = read('workspace-core.html');
  const css = read('workspace-dashboard.css');
  const overview = html.split('<section id="view-overview"')[1].split('<section id="view-assignments"')[0];
  assert.doesNotMatch(overview, /ac-dashboard-focus|ac-focus-(primary|secondary)/);
  assert.match(css, /\.ac-contributor-dashboard #view-overview > \.quick-stats,[^{]*\{ display: none; \}/);
  assert.match(css, /\.ac-project-grid\s*\{\s*grid-template-columns: minmax\(0,1fr\)/);
  assert.match(html, /<section id="view-earnings"/);
  assert.match(html, /<section id="view-activity"/);
});
