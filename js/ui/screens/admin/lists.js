import { app } from '../../../app.js';
import { h, toast, confirmDialog } from '../../dom.js';
import { go } from '../../router.js';
import { header, seg, toggle } from './common.js';
import { listWords, parsePaste, addWordsToList, editWord, wordKey, STAGES, STAGE_NAMES } from '../../../core/words.js';

const count = id => listWords(app.state, id, app.basicIndex).length;

export function listsScreen(el) {
  const s = app.state.settings;
  const lists = Object.values(app.state.lists);
  const nameInput = h('input', { class: 'input', placeholder: '새 단어장 이름 (예: 3단원, 학원 12주차)', maxlength: '20' });
  el.append(h('div', { class: 'screen' },
    header('단어장'),
    h('div', { class: 'card col' },
      h('b', {}, '지금 공부할 단어장'),
      h('select', { class: 'input', onchange: e => { s.activeListId = e.target.value; app.save(); toast('공부할 단어장을 바꿨어요'); } },
        lists.map(l => { const o = h('option', { value: l.id }, `${l.name} (${count(l.id)})`); o.selected = l.id === s.activeListId; return o; })),
      h('div', { class: 'field' }, h('label', {}, '복습 범위'),
        seg([['mix', '섞기 (공부한 모든 단어)'], ['list', '이 단어장만']], s.reviewScope, v => { s.reviewScope = v; app.save(); })),
      h('div', { class: 'field' }, h('label', {}, '기본 단어장 시작 단계'),
        seg(STAGES.map(st => [st, STAGE_NAMES[st]]), s.basicStartStage, v => { s.basicStartStage = v; app.save(); }),
        h('button', { class: 'btn', onclick: () => go('#placement?from=admin') }, app.state.stats.placement ? `📏 수준 진단 다시 하기 (지난번: ${STAGE_NAMES[app.state.stats.placement.stage]})` : '📏 수준 진단으로 시작 단계 정하기'))),
    h('div', { class: 'section-title' }, '단어장 목록'),
    lists.map(l => h('button', { class: 'btn game-card', onclick: () => go(`#admin/list?id=${encodeURIComponent(l.id)}`) },
      h('span', { class: 'e' }, l.id === 'basic' ? '📘' : l.id === 'fav' ? '⭐' : '📗'),
      h('span', { class: 'grow' }, h('div', { class: 't' }, l.name + (l.id === s.activeListId ? ' · 공부 중' : '')),
        h('div', { class: 'r' }, `${count(l.id)}단어${l.skipLearn ? ' · 배우기 건너뛰기' : ''}`)))),
    h('div', { class: 'card col' },
      h('b', {}, '새 단어장 만들기'), nameInput,
      h('button', {
        class: 'btn btn-primary', onclick: () => {
          const name = nameInput.value.trim();
          if (!name) return toast('이름을 입력해 주세요');
          const id = 'l' + Date.now().toString(36);
          app.state.lists[id] = { id, name, skipLearn: false, keys: [] };
          app.save();
          go(`#admin/list?id=${id}`);
        },
      }, '만들기'))));
}

export function listScreen(el, query) {
  const list = app.state.lists[query.id];
  if (!list) { setTimeout(() => go('#admin/lists'), 0); return; }
  const s = app.state.settings;
  const isBasic = list.id === 'basic';
  const words = listWords(app.state, list.id, app.basicIndex);
  const rerender = () => go(`#admin/list?id=${encodeURIComponent(list.id)}&t=${Date.now()}`);

  const paste = h('textarea', { class: 'input', placeholder: '엑셀·구글시트에서 복사해 붙여넣거나 한 줄에 하나씩:\napple\t사과\nbrave - 용감한\nriver, 강' });
  const preview = h('div', { class: 'muted' });
  paste.addEventListener('input', () => {
    const r = parsePaste(paste.value);
    const existing = new Set(list.keys || []);
    const fresh = r.words.filter(w => !existing.has(wordKey(w.en))).length;
    preview.textContent = paste.value.trim() ? `${fresh}개 추가, ${r.words.length - fresh}개 이미 있음${r.skipped ? `, ${r.skipped}줄 못 읽음` : ''}` : '';
  });
  const en = h('input', { class: 'input', placeholder: '영어 (예: look after)' });
  const ko = h('input', { class: 'input', placeholder: '뜻 (쉼표로 여러 개)' });

  const nameInput = h('input', { class: 'input', value: list.name, maxlength: '20' });
  const editable = !isBasic;

  // 단어 고치기: 철자, 뜻, 예문(선택)
  function openEdit(w) {
    const f = {
      en: h('input', { class: 'input', value: w.en, placeholder: '영어' }),
      ko: h('input', { class: 'input', value: w.ko.join(', '), placeholder: '뜻 (쉼표로 여러 개)' }),
      ex: h('input', { class: 'input', value: w.ex || '', placeholder: '예문 (없어도 돼요)' }),
      exKo: h('input', { class: 'input', value: w.exKo || '', placeholder: '예문 뜻 (없어도 돼요)' }),
    };
    const close = () => back.remove();
    const save = () => {
      const r = editWord(app.state, list.id, w.key, { en: f.en.value, ko: f.ko.value.split(/[,;/]/), ex: f.ex.value, exKo: f.exKo.value }, app.basicIndex);
      if (!r.ok) return toast(r.reason);
      app.save(); close();
      toast(r.merged ? '같은 단어가 있어서 뜻을 합쳤어요' : '고쳤어요');
      rerender();
    };
    const back = h('div', { class: 'modal-back', onclick: e => { if (e.target === back) close(); } },
      h('div', { class: 'modal col', role: 'dialog', 'aria-label': '단어 고치기' },
        h('b', {}, '단어 고치기'), f.en, f.ko, f.ex, f.exKo,
        h('div', { class: 'muted' }, '철자를 고쳐도 학습 기록은 그대로 이어져요.'),
        h('div', { class: 'row' }, h('button', { class: 'btn', onclick: close }, '취소'), h('button', { class: 'btn btn-primary', onclick: save }, '저장'))));
    document.body.append(back);
    f.ko.focus();
  }

  el.append(h('div', { class: 'screen' },
    header(list.name, '#admin/lists'),
    h('div', { class: 'card col' },
      list.builtin ? null : h('div', { class: 'row' }, h('div', { class: 'grow' }, nameInput),
        h('button', { class: 'btn btn-small', onclick: () => { list.name = nameInput.value.trim() || list.name; app.save(); toast('이름을 바꿨어요'); } }, '저장')),
      s.activeListId === list.id ? h('div', { class: 'banner blue' }, '✅ 지금 공부 중인 단어장') :
        h('button', { class: 'btn btn-info', onclick: () => { s.activeListId = list.id; app.save(); rerender(); } }, '이 단어장으로 공부하기'),
      isBasic ? h('div', { class: 'muted' }, `기본 단어장: ${STAGE_NAMES[s.basicStartStage]}부터 ${words.length}단어 (시작 단계는 단어장 화면에서 바꿀 수 있어요)`) :
        toggle('배우기 건너뛰기 (암기 카드 없이 바로 퀴즈)', list.skipLearn, v => { list.skipLearn = v; app.save(); })),
    editable ? h('div', { class: 'card col' },
      h('b', {}, '붙여넣기로 여러 개 넣기'), paste, preview,
      h('button', {
        class: 'btn btn-primary', onclick: () => {
          const r = parsePaste(paste.value);
          if (!r.words.length) return toast('읽을 수 있는 단어가 없어요');
          const res = addWordsToList(app.state, list.id, r.words, app.basicIndex);
          app.save();
          toast(`${res.added}개 추가했어요${res.merged ? ` (${res.merged}개는 뜻을 합쳤어요)` : ''}`);
          rerender();
        },
      }, '저장'),
      h('b', { style: { marginTop: '8px' } }, '하나씩 넣기'), en, ko,
      h('button', {
        class: 'btn', onclick: () => {
          const meanings = ko.value.split(/[,;/]/).map(x => x.trim()).filter(Boolean);
          if (!en.value.trim() || !meanings.length) return toast('영어와 뜻을 모두 입력해 주세요');
          addWordsToList(app.state, list.id, [{ en: en.value.trim(), ko: meanings }], app.basicIndex);
          app.save(); toast('추가했어요'); rerender();
        },
      }, '추가')) : null,
    h('div', { class: 'section-title' }, `단어 ${words.length}개`),
    h('div', { class: 'card' }, words.length ? words.slice(0, isBasic ? 300 : 2000).map(w => h('div', { class: 'list-row' },
      h('b', {}, w.en), h('span', { class: 'muted grow' }, w.ko.join(', ')),
      editable ? h('button', { class: 'btn-ghost', 'aria-label': '고치기', onclick: () => openEdit(w) }, '✏️') : null,
      editable ? h('button', {
        class: 'btn-ghost', 'aria-label': '삭제', onclick: () => {
          list.keys = list.keys.filter(k => k !== w.key);
          app.save(); rerender();
        },
      }, '🗑️') : null)) : h('div', { class: 'muted' }, '아직 단어가 없어요'),
      isBasic && words.length > 300 ? h('div', { class: 'muted' }, `… 외 ${words.length - 300}개`) : null),
    list.builtin ? null : h('button', {
      class: 'btn btn-danger', onclick: async () => {
        if (!(await confirmDialog(`'${list.name}' 단어장을 삭제할까요? 학습 기록은 남아요.`, { ok: '삭제' }))) return;
        delete app.state.lists[list.id];
        if (s.activeListId === list.id) s.activeListId = 'basic';
        app.save(); go('#admin/lists');
      },
    }, '단어장 삭제')));
}
