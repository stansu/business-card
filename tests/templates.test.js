import test from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeXml,
  buildContext,
  renderTemplate,
  validateTemplate,
  renderCard,
  sanitizeFileName,
  buildFileName,
  CARD_SIZE,
  CARD_TEMPLATE,
} from '../src/templates.js';

const BRAND = {
  company_zh: '範例科技股份有限公司',
  company_en: 'EXAMPLE TECHNOLOGY CO., LTD.',
  tel: '886 2 1234 5678',
  fax: '886 2 1234 5679',
  website: 'www.example.com',
};

const EMPLOYEE = {
  employee_id: 'A001',
  name_zh: '張志明',
  name_en: 'Ming Chang',
  title_zh: '設計師',
  title_en: 'Designer',
  dept_zh: '設計部',
  ext: '233',
  phone: '0912 345 678',
  email: 'ming.chang@example.com',
};

test('escapeXml escapes the five XML special characters', () => {
  assert.equal(escapeXml(`& < > " '`), '&amp; &lt; &gt; &quot; &apos;');
  assert.equal(escapeXml(null), '');
  assert.equal(escapeXml(undefined), '');
});

test('sanitizeFileName removes characters that break downloads', () => {
  assert.equal(sanitizeFileName('A/B:C*D?E"F<G>H|I'), 'A_B_C_D_E_F_G_H_I');
  assert.equal(sanitizeFileName('  spaced   name  '), 'spaced name');
  assert.equal(sanitizeFileName('x'.repeat(100)).length, 80);
});

test('buildFileName uses employee id and Chinese name, with fallbacks', () => {
  assert.equal(buildFileName({ employee_id: 'A001', name_zh: '張志明' }), 'A001_張志明.svg');
  assert.equal(buildFileName({ employee_id: '', name_en: 'Ming Chang' }), 'NOID_Ming Chang.svg');
  assert.equal(buildFileName({}), 'NOID_card.svg');
});

test('renderTemplate supports variables and nested conditions', () => {
  const template = '{{name}}|{{#if a}}A{{#if b}}B{{/if}}C{{/if}}|{{#if c}}C{{/if}}';
  assert.equal(renderTemplate(template, { name: 'X', a: true, b: false, c: false }), 'X|AC|');
  assert.equal(renderTemplate(template, { name: 'X', a: true, b: true, c: true }), 'X|ABC|C');
});

test('renderTemplate auto-closes a missing {{/if}}', () => {
  assert.equal(renderTemplate('{{#if a}}shown', { a: true }), 'shown');
});

test('validateTemplate rejects unsafe or incomplete templates', () => {
  assert.match(validateTemplate('<svg></svg>'), /缺少/);
  assert.match(validateTemplate('<div>{{name_zh}}</div>'), /SVG/);
  assert.match(validateTemplate('<svg><script>alert(1)</script>{{name_zh}}</svg>'), /script/);
  assert.match(validateTemplate('<svg><text onclick="x">{{name_zh}}</text></svg>'), /事件/);
  assert.equal(validateTemplate('<svg><text>{{name_zh}}</text></svg>'), null);
  assert.equal(validateTemplate(CARD_TEMPLATE), null);
});

test('buildContext flags optional fields correctly', () => {
  const withEnglish = buildContext(EMPLOYEE, BRAND);
  assert.equal(withEnglish.has_english, '1');
  assert.equal(withEnglish.has_phone, '1');
  assert.equal(withEnglish.has_fax, '1');

  const minimal = buildContext({ name_zh: '只有中文' }, { ...BRAND, fax: '' });
  assert.equal(minimal.has_english, '');
  assert.equal(minimal.has_phone, '');
  assert.equal(minimal.has_fax, '');
});

test('renderCard produces a self-contained SVG for a full employee', () => {
  const svg = renderCard(EMPLOYEE, BRAND);
  assert.match(svg, /^<\?xml/);
  assert.match(svg, /<svg/);
  assert.match(svg, /張志明/);
  assert.match(svg, /Ming Chang/);
  assert.match(svg, /Mobile 0912 345 678/);
  assert.match(svg, /Fax 886 2 1234 5679/);
  assert.doesNotMatch(svg, /data-size=/);
});

test('renderCard hides optional rows and the English card when data is absent', () => {
  const svg = renderCard({ employee_id: 'B1', name_zh: '王小明' }, { ...BRAND, fax: '' });
  assert.match(svg, /王小明/);
  assert.doesNotMatch(svg, /Mobile/);
  assert.doesNotMatch(svg, /Fax/);
  assert.doesNotMatch(svg, /translate\(90 0\)/);
});

test('renderCard XML-escapes employee values', () => {
  const svg = renderCard(
    { employee_id: 'C1', name_zh: 'A&B <Test>', name_en: 'A&B', email: 'a&b@example.com' },
    BRAND,
  );
  assert.match(svg, /A&amp;B &lt;Test&gt;/);
  assert.doesNotMatch(svg, /A&B <Test>/);
});

test('card size is 180 × 54 mm', () => {
  assert.deepEqual(CARD_SIZE, { width: 180, height: 54, unit: 'mm' });
});
