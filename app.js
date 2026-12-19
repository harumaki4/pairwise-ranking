/**
 * app.js
 * UI制御・グループ管理・状態管理・localStorage永続化・JSONバックアップ/復元
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'pairwise_product_ranking_v1';
  const DEFAULT_GROUP_ID = 'grp_default';

  const DESK_SPEAKER_BULK_ITEMS = [
    {
      name: 'Polk Signature Elite ES10',
      price: null,
      category: 'グループA',
      memo: '2.1/3.0系 / 80 Hz-40 kHz / 84 dB / 4-8Ω / 100 mm / 25 mm'
    },
    {
      name: 'DALI SPEKTOR 1',
      price: null,
      category: 'グループA',
      memo: '4.8系 / 59 Hz-26 kHz / 83 dB / 6Ω / 114 mm / 21 mm'
    },
    {
      name: 'DALI KUPID',
      price: null,
      category: 'グループA',
      memo: '4.9系 / 63 Hz-25 kHz / 83 dB / 4Ω / 114 mm / 26 mm'
    },
    {
      name: 'Wharfedale DIAMOND 12.0i',
      price: null,
      category: 'グループA',
      memo: '70 Hz - 20 kHz / 87 dB / 4Ω / 100 mm / 25 mm'
    },
    {
      name: 'DALI OPTICON 1 Mk2',
      price: null,
      category: 'グループB',
      memo: '11.9系 / 62 Hz-25 kHz / 85 dB / 4Ω / 120 mm / 29 mm'
    },
    {
      name: 'DALI OBERON 1',
      price: null,
      category: 'グループB',
      memo: '5.9/7.5系 / 51 Hz-26 kHz / 86 dB / 6Ω / 133 mm / 29 mm'
    },
    {
      name: 'DALI SONIK 1',
      price: null,
      category: 'グループB',
      memo: '6.7/9.0系 / 50 Hz-26 kHz / 86 dB / 6Ω / 130 mm / 29 mm'
    },
    {
      name: 'B&W 607 S3',
      price: null,
      category: 'グループB',
      memo: '10.7/11.3系 / 52 Hz-28 kHz / 84 dB / 8Ω(3.0) / 130 mm / 25 mm'
    },
    {
      name: 'DALI SPEKTOR 2',
      price: null,
      category: 'グループB',
      memo: '5.9系 / 54 Hz-26 kHz / 84.5 dB / 6Ω / 133 mm / 25 mm'
    },
    {
      name: 'KEF Q1 Meta',
      price: null,
      category: 'グループB',
      memo: '7.9/8.8系 / 51 Hz-20 kHz / 86 dB / 4Ω(3.2) / 130 mm Uni-Q / 25 mm'
    },
    {
      name: 'Polk Signature Elite ES15',
      price: null,
      category: 'グループB',
      memo: '4.6系 / 48 Hz - 40 kHz / 85 dB / 8Ω / 133 mm / 25 mm'
    },
    {
      name: 'Wharfedale DIAMOND 12.1',
      price: null,
      category: 'グループC',
      memo: '5.0系 / 65 Hz-20 kHz / 88 dB / 4Ω / 130 mm / 25 mm'
    }
  ];

  const OFFICE_CHAIR_BULK_ITEMS = [
    { name: 'ハーマンミラー アーロン リマスタード', price: null, category: 'ハーマンミラー', memo: '前傾: 5°' },
    { name: 'ハーマンミラー セイル', price: null, category: 'ハーマンミラー', memo: '前傾対応' },
    { name: 'オカムラ シルフィー', price: null, category: 'オカムラ', memo: '前傾: 最大10°' },
    { name: 'エルゴヒューマン PRO2', price: null, category: 'エルゴヒューマン', memo: '前傾チルト' },
    { name: 'エルゴヒューマン FIT2', price: null, category: 'エルゴヒューマン', memo: '前傾チルト' },
    { name: 'エルゴヒューマン ENJOY2', price: null, category: 'エルゴヒューマン', memo: '前傾チルト' },
    { name: 'イトーキ バーテブラ03', price: null, category: 'イトーキ', memo: '座面前傾対応' },
    { name: 'FlexiSpot C7 Pro', price: null, category: 'FlexiSpot', memo: '前傾チルト' },
    { name: 'FlexiSpot C7 Morpher', price: null, category: 'FlexiSpot', memo: '前傾: 最大10°' }
  ];

  let state = {
    activeGroupId: DEFAULT_GROUP_ID,
    groups: [
      { id: DEFAULT_GROUP_ID, name: 'デフォルト' }
    ],
    items: [],
    comparisons: []
  };

  let currentPair = null;
  let lastPairKey = null;

  function generateId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function ensureGroupsIntegrity() {
    if (!Array.isArray(state.groups) || state.groups.length === 0) {
      state.groups = [{ id: DEFAULT_GROUP_ID, name: 'デフォルト' }];
    }
    const validGroupIds = new Set(state.groups.map((g) => g.id));
    if (!validGroupIds.has(state.activeGroupId)) {
      state.activeGroupId = state.groups[0].id;
    }
    state.items.forEach((item) => {
      if (!item.groupId || !validGroupIds.has(item.groupId)) {
        item.groupId = state.groups[0].id;
      }
    });
    const itemGroupMap = new Map(state.items.map((it) => [it.id, it.groupId]));
    state.comparisons = state.comparisons.filter((c) => {
      const lg = itemGroupMap.get(c.leftId);
      const rg = itemGroupMap.get(c.rightId);
      if (!lg || !rg || lg !== rg || c.leftId === c.rightId) return false;
      c.groupId = lg;
      return true;
    });
  }

  function getActiveGroup() {
    return state.groups.find((g) => g.id === state.activeGroupId) || state.groups[0];
  }

  function getActiveItems() {
    return state.items.filter((item) => item.groupId === state.activeGroupId);
  }

  function getActiveComparisons() {
    return state.comparisons.filter((c) => c.groupId === state.activeGroupId);
  }

  function findOrCreateGroupByName(groupName) {
    const existing = state.groups.find((g) => g.name.trim() === groupName.trim());
    if (existing) return existing;
    const newGroup = {
      id: generateId('grp'),
      name: groupName.trim()
    };
    state.groups.push(newGroup);
    return newGroup;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.items) && Array.isArray(parsed.comparisons)) {
        state.groups = Array.isArray(parsed.groups) && parsed.groups.length > 0
          ? parsed.groups
          : [{ id: DEFAULT_GROUP_ID, name: 'デフォルト' }];
        state.activeGroupId = parsed.activeGroupId || state.groups[0].id;
        state.items = parsed.items;
        state.comparisons = parsed.comparisons;
        ensureGroupsIntegrity();
      }
    } catch (err) {
      console.error('データの読み込みに失敗しました:', err);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      alert('ブラウザへのデータ保存に失敗しました。JSONバックアップを推奨します。');
      console.error(err);
    }
  }

  function formatPrice(price) {
    if (price === null || price === undefined || price === '') return '価格未設定';
    const num = Number(price);
    if (Number.isNaN(num)) return String(price);
    return `¥${num.toLocaleString('ja-JP')}`;
  }

  function getPairKey(id1, id2) {
    return id1 < id2 ? `${id1}::${id2}` : `${id2}::${id1}`;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function renderGroupBar() {
    const sel = document.getElementById('select-active-group');
    const delBtn = document.getElementById('btn-delete-group');
    if (!sel) return;

    sel.innerHTML = state.groups
      .map((g) => {
        const count = state.items.filter((it) => it.groupId === g.id).length;
        return `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)} (${count}件)</option>`;
      })
      .join('');
    sel.value = state.activeGroupId;

    if (delBtn) {
      delBtn.disabled = state.groups.length <= 1;
    }
  }

  function getCurrentTabName() {
    const activeBtn = document.querySelector('.tab-btn.active');
    return activeBtn ? activeBtn.dataset.tab : 'compare';
  }

  function refreshCurrentView() {
    renderGroupBar();
    updateBadge();
    const tab = getCurrentTabName();
    if (tab === 'compare') renderCompareView();
    if (tab === 'ranking') renderRankingView();
    if (tab === 'items') renderItemsView();
    if (tab === 'data') renderDataView();
  }

  function switchGroup(groupId) {
    if (groupId === state.activeGroupId) return;
    if (!state.groups.some((g) => g.id === groupId)) return;
    state.activeGroupId = groupId;
    currentPair = null;
    lastPairKey = null;
    document.getElementById('last-action-banner').classList.add('hidden');
    resetItemForm();
    saveState();
    refreshCurrentView();
  }

  function addNewGroup() {
    const name = prompt('新しいグループ名を入力してください（例: 電子レンジ、オフィスチェア）');
    if (!name || !name.trim()) return;
    const trimmed = name.trim();
    const newGroup = {
      id: generateId('grp'),
      name: trimmed
    };
    state.groups.push(newGroup);
    state.activeGroupId = newGroup.id;
    currentPair = null;
    lastPairKey = null;
    document.getElementById('last-action-banner').classList.add('hidden');
    resetItemForm();
    saveState();
    refreshCurrentView();
  }

  function renameActiveGroup() {
    const group = getActiveGroup();
    if (!group) return;
    const nextName = prompt('グループ名を変更してください:', group.name);
    if (!nextName || !nextName.trim()) return;
    group.name = nextName.trim();
    saveState();
    renderGroupBar();
  }

  function deleteActiveGroup() {
    if (state.groups.length <= 1) {
      alert('最低1つのグループが必要なため削除できません。');
      return;
    }
    const group = getActiveGroup();
    const itemCount = getActiveItems().length;
    const cmpCount = getActiveComparisons().length;
    const msg = `グループ「${group.name}」を削除しますか？
含まれる商品 ${itemCount}件 と比較履歴 ${cmpCount}件 も同時に削除されます。`;
    if (!confirm(msg)) return;

    state.items = state.items.filter((it) => it.groupId !== group.id);
    state.comparisons = state.comparisons.filter((c) => c.groupId !== group.id);
    state.groups = state.groups.filter((g) => g.id !== group.id);
    state.activeGroupId = state.groups[0].id;
    currentPair = null;
    lastPairKey = null;
    document.getElementById('last-action-banner').classList.add('hidden');
    resetItemForm();
    saveState();
    refreshCurrentView();
  }

  window.switchTab = function (tabName) {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const isTarget = btn.dataset.tab === tabName;
      btn.classList.toggle('active', isTarget);
      btn.setAttribute('aria-selected', String(isTarget));
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `tab-${tabName}`);
    });

    if (tabName === 'compare') renderCompareView();
    if (tabName === 'ranking') renderRankingView();
    if (tabName === 'items') renderItemsView();
    if (tabName === 'data') renderDataView();
  };

  function setManualPair(leftId, rightId) {
    if (!leftId || !rightId) return;
    if (leftId === rightId) {
      alert('同じ商品同士は比較できません。別の商品を選んでください。');
      return;
    }
    const activeItems = getActiveItems();
    const itemMap = new Map(activeItems.map((item) => [item.id, item]));
    const left = itemMap.get(leftId);
    const right = itemMap.get(rightId);
    if (!left || !right) return;
    currentPair = { left, right };
    renderCompareView();
  }

  function renderPairSelectors(activeItems, validComparisons) {
    const leftSelect = document.getElementById('select-left-item');
    const rightSelect = document.getElementById('select-right-item');
    const startBtn = document.getElementById('btn-start-manual-pair');
    if (!leftSelect || !rightSelect) return;

    if (!activeItems || activeItems.length < 2) {
      const emptyOpt = '<option value="">商品を2つ以上登録してください</option>';
      leftSelect.innerHTML = emptyOpt;
      rightSelect.innerHTML = emptyOpt;
      leftSelect.disabled = true;
      rightSelect.disabled = true;
      if (startBtn) startBtn.disabled = true;
      return;
    }

    leftSelect.disabled = false;
    rightSelect.disabled = false;
    if (startBtn) startBtn.disabled = false;

    const countById = new Map();
    validComparisons.forEach((c) => {
      countById.set(c.leftId, (countById.get(c.leftId) || 0) + 1);
      countById.set(c.rightId, (countById.get(c.rightId) || 0) + 1);
    });

    const prevLeft = leftSelect.value;
    const prevRight = rightSelect.value;

    const optionsHtml = activeItems
      .map((item) => {
        const cnt = countById.get(item.id) || 0;
        const safeId = String(item.id || '').replace(/"/g, '&quot;');
        return `<option value="${safeId}">${escapeHtml(item.name)}（比較${cnt}回）</option>`;
      })
      .join('');

    leftSelect.innerHTML = optionsHtml;
    rightSelect.innerHTML = optionsHtml;

    const validIdSet = new Set(activeItems.map((it) => it.id));
    if (currentPair && validIdSet.has(currentPair.left.id) && validIdSet.has(currentPair.right.id)) {
      leftSelect.value = currentPair.left.id;
      rightSelect.value = currentPair.right.id;
    } else {
      leftSelect.value = validIdSet.has(prevLeft) ? prevLeft : activeItems[0].id;
      rightSelect.value = validIdSet.has(prevRight) ? prevRight : activeItems[1].id;
    }
  }

  function renderRecommendedBattles(activeItems, activeComparisons, rankings) {
    const container = document.getElementById('recommended-battles-list');
    if (!container) return;

    const recs = window.RankingEngine.getRecommendedBattles(activeItems, activeComparisons, {
      limit: 4,
      currentRankings: rankings
    });

    if (recs.length === 0) {
      container.innerHTML = '<p class="box-sub">推奨バトルを表示するには商品を2件以上登録してください。</p>';
      return;
    }

    container.innerHTML = recs
      .map(
        (rec, idx) => `
        <button type="button" class="rec-battle-btn" data-rec-index="${idx}" data-left-id="${escapeHtml(rec.left.id)}" data-right-id="${escapeHtml(rec.right.id)}">
          <span class="rec-meta">${escapeHtml(rec.reason)}</span>
          <span class="rec-matchup">${escapeHtml(rec.left.name)} <small>vs</small> ${escapeHtml(rec.right.name)}</span>
          <span class="rec-sub">対戦履歴: ${rec.pairCount}回 / 最小比較数: ${rec.minCount}回</span>
        </button>
      `
      )
      .join('');
  }

  function pickNextPair(forceDifferent = false) {
    const activeItems = getActiveItems();
    const activeComparisons = getActiveComparisons();
    if (activeItems.length < 2) {
      currentPair = null;
      return;
    }
    const rankings = window.RankingEngine.calculateBradleyTerry(activeItems, activeComparisons);
    const excludeKey = forceDifferent && currentPair
      ? getPairKey(currentPair.left.id, currentPair.right.id)
      : lastPairKey;

    currentPair = window.RankingEngine.selectNextPair(activeItems, activeComparisons, {
      excludePairKey: excludeKey,
      currentRankings: rankings
    });
  }

  function renderCompareView() {
    const activeItems = getActiveItems();
    const activeComparisons = getActiveComparisons();
    const n = activeItems.length;
    const validComparisons = activeComparisons.filter((c) => c.result !== 'skip');
    const totalPossiblePairs = n >= 2 ? (n * (n - 1)) / 2 : 0;

    document.getElementById('compare-progress-text').textContent =
      `比較回数: ${validComparisons.length}回 / 全ペア網羅目安: ${totalPossiblePairs}回`;

    const emptyEl = document.getElementById('compare-empty-state');
    const arenaEl = document.getElementById('compare-arena');

    if (n < 2) {
      emptyEl.classList.remove('hidden');
      arenaEl.classList.add('hidden');
      currentPair = null;
      return;
    }

    emptyEl.classList.add('hidden');
    arenaEl.classList.remove('hidden');

    const itemMap = new Map(activeItems.map((item) => [item.id, item]));
    if (
      !currentPair ||
      !itemMap.has(currentPair.left.id) ||
      !itemMap.has(currentPair.right.id) ||
      currentPair.left.id === currentPair.right.id
    ) {
      pickNextPair(false);
    } else {
      currentPair.left = itemMap.get(currentPair.left.id);
      currentPair.right = itemMap.get(currentPair.right.id);
    }

    if (!currentPair) return;

    const countById = new Map();
    validComparisons.forEach((c) => {
      countById.set(c.leftId, (countById.get(c.leftId) || 0) + 1);
      countById.set(c.rightId, (countById.get(c.rightId) || 0) + 1);
    });

    const left = currentPair.left;
    const right = currentPair.right;

    document.getElementById('left-name').textContent = left.name;
    document.getElementById('left-price').textContent = formatPrice(left.price);
    document.getElementById('left-category').textContent = left.category || '';
    document.getElementById('left-memo').textContent = left.memo || '（メモなし）';
    document.getElementById('left-stats').textContent = `これまでの比較: ${countById.get(left.id) || 0}回`;

    document.getElementById('right-name').textContent = right.name;
    document.getElementById('right-price').textContent = formatPrice(right.price);
    document.getElementById('right-category').textContent = right.category || '';
    document.getElementById('right-memo').textContent = right.memo || '（メモなし）';
    document.getElementById('right-stats').textContent = `これまでの比較: ${countById.get(right.id) || 0}回`;

    const rankings = window.RankingEngine.calculateBradleyTerry(activeItems, activeComparisons);
    renderPairSelectors(activeItems, validComparisons);
    renderRecommendedBattles(activeItems, activeComparisons, rankings);
  }

  function recordComparison(result) {
    if (!currentPair) return;

    const record = {
      id: generateId('cmp'),
      groupId: state.activeGroupId,
      leftId: currentPair.left.id,
      rightId: currentPair.right.id,
      result,
      timestamp: new Date().toISOString()
    };

    if (result !== 'skip') {
      state.comparisons.push(record);
      saveState();

      const banner = document.getElementById('last-action-banner');
      const textEl = document.getElementById('last-action-text');
      const label =
        result === 'left'
          ? `「${currentPair.left.name}」の勝ちを記録`
          : result === 'right'
          ? `「${currentPair.right.name}」の勝ちを記録`
          : `「${currentPair.left.name}」と「${currentPair.right.name}」の同等を記録`;
      textEl.textContent = label;
      banner.classList.remove('hidden');
    }

    lastPairKey = getPairKey(currentPair.left.id, currentPair.right.id);
    pickNextPair(true);
    renderCompareView();
  }

  function undoLastComparison() {
    let lastIdx = -1;
    for (let i = state.comparisons.length - 1; i >= 0; i--) {
      if (state.comparisons[i].groupId === state.activeGroupId) {
        lastIdx = i;
        break;
      }
    }
    if (lastIdx === -1) return;

    const [removed] = state.comparisons.splice(lastIdx, 1);
    saveState();

    const itemMap = new Map(getActiveItems().map((item) => [item.id, item]));
    if (itemMap.has(removed.leftId) && itemMap.has(removed.rightId)) {
      currentPair = {
        left: itemMap.get(removed.leftId),
        right: itemMap.get(removed.rightId)
      };
    }
    document.getElementById('last-action-banner').classList.add('hidden');
    renderCompareView();
  }

  function renderRankingView() {
    const activeItems = getActiveItems();
    const activeComparisons = getActiveComparisons();
    const emptyEl = document.getElementById('ranking-empty-state');
    const tableWrap = document.getElementById('ranking-table-wrapper');
    const noticeEl = document.getElementById('ranking-notice');
    const tbody = document.getElementById('ranking-tbody');

    if (activeItems.length === 0) {
      emptyEl.classList.remove('hidden');
      tableWrap.classList.add('hidden');
      noticeEl.classList.add('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    tableWrap.classList.remove('hidden');

    const rankings = window.RankingEngine.calculateBradleyTerry(activeItems, activeComparisons);
    const uncomparedCount = rankings.filter((r) => r.count === 0).length;
    const lowConfCount = rankings.filter((r) => r.count > 0 && r.count < 3).length;

    if (uncomparedCount > 0 || lowConfCount > 0) {
      const msgs = [];
      if (uncomparedCount > 0) msgs.push(`未比較の商品が ${uncomparedCount}件 あります（初期スコア 50.0 で表示）`);
      if (lowConfCount > 0) msgs.push(`比較3回未満の暫定順位商品が ${lowConfCount}件 あります`);
      noticeEl.textContent = `※ ${msgs.join('。')}。比較を進めると順位の精度が上がります。`;
      noticeEl.classList.remove('hidden');
    } else {
      noticeEl.classList.add('hidden');
    }

    tbody.innerHTML = rankings
      .map((r) => {
        const rankClass = r.rank <= 3 && r.count > 0 ? `rank-${r.rank}` : '';
        return `
          <tr>
            <td class="rank-num ${rankClass}">${r.rank}</td>
            <td>
              <strong>${escapeHtml(r.item.name)}</strong><br>
              <small style="color: var(--text-muted);">${formatPrice(r.item.price)}${r.item.category ? ' / ' + escapeHtml(r.item.category) : ''}</small>
            </td>
            <td>
              <div class="score-bar-wrap">
                <span class="score-val">${r.score.toFixed(1)}</span>
                <div class="score-bar"><div class="score-bar-fill" style="width: ${Math.min(100, Math.max(0, r.score))}%"></div></div>
              </div>
            </td>
            <td>${r.wins}-${r.losses}-${r.draws} <small>(${r.count}回)</small></td>
            <td><span class="badge-conf conf-${r.confidence}">${r.confidenceLabel}</span></td>
          </tr>
        `;
      })
      .join('');
  }

  function updateBadge() {
    document.getElementById('item-count-badge').textContent = String(getActiveItems().length);
  }

  function renderItemsView() {
    updateBadge();
    renderGroupBar();
    const activeItems = getActiveItems();
    const listEl = document.getElementById('items-list');
    if (activeItems.length === 0) {
      listEl.innerHTML = '<div class="empty-box"><p>このグループにはまだ商品が登録されていません。フォームから追加するか、一括追加ボタンをお試しください。</p></div>';
      return;
    }

    listEl.innerHTML = activeItems
      .map(
        (item) => `
        <div class="item-row-card">
          <div class="item-row-info">
            <h3>${escapeHtml(item.name)}</h3>
            <div class="item-row-meta">${formatPrice(item.price)}${item.category ? ' ・ ' + escapeHtml(item.category) : ''}</div>
            ${item.memo ? `<div class="item-row-memo">${escapeHtml(item.memo)}</div>` : ''}
          </div>
          <div class="item-row-btns">
            <button class="btn-secondary btn-sm" data-action="edit" data-id="${item.id}">編集</button>
            <button class="btn-danger btn-sm" data-action="delete" data-id="${item.id}">削除</button>
          </div>
        </div>
      `
      )
      .join('');
  }

  function resetItemForm() {
    document.getElementById('edit-item-id').value = '';
    document.getElementById('input-name').value = '';
    document.getElementById('input-price').value = '';
    document.getElementById('input-category').value = '';
    document.getElementById('input-memo').value = '';
    document.getElementById('form-title').textContent = '新規商品の登録';
    document.getElementById('btn-save-item').textContent = '登録する';
    document.getElementById('btn-cancel-edit').classList.add('hidden');
  }

  function handleItemFormSubmit(e) {
    e.preventDefault();
    const editId = document.getElementById('edit-item-id').value;
    const name = document.getElementById('input-name').value.trim();
    const priceRaw = document.getElementById('input-price').value.trim();
    const category = document.getElementById('input-category').value.trim();
    const memo = document.getElementById('input-memo').value.trim();

    if (!name) return;

    const price = priceRaw === '' ? null : Number(priceRaw);

    if (editId) {
      const target = state.items.find((item) => item.id === editId);
      if (target) {
        target.name = name;
        target.price = price;
        target.category = category;
        target.memo = memo;
      }
    } else {
      state.items.push({
        id: generateId('itm'),
        groupId: state.activeGroupId,
        name,
        price,
        category,
        memo,
        createdAt: new Date().toISOString()
      });
    }

    saveState();
    resetItemForm();
    renderItemsView();
  }

  function startEditItem(id) {
    const item = state.items.find((x) => x.id === id);
    if (!item) return;
    document.getElementById('edit-item-id').value = item.id;
    document.getElementById('input-name').value = item.name;
    document.getElementById('input-price').value = item.price !== null ? item.price : '';
    document.getElementById('input-category').value = item.category || '';
    document.getElementById('input-memo').value = item.memo || '';
    document.getElementById('form-title').textContent = '商品の編集';
    document.getElementById('btn-save-item').textContent = '更新する';
    document.getElementById('btn-cancel-edit').classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function deleteItem(id) {
    const item = state.items.find((x) => x.id === id);
    if (!item) return;
    const relatedCount = state.comparisons.filter((c) => c.leftId === id || c.rightId === id).length;
    const msg =
      relatedCount > 0
        ? `「${item.name}」を削除しますか？
関連する比較履歴 ${relatedCount}件 も同時に削除されます。`
        : `「${item.name}」を削除しますか？`;

    if (!confirm(msg)) return;

    state.items = state.items.filter((x) => x.id !== id);
    state.comparisons = state.comparisons.filter((c) => c.leftId !== id && c.rightId !== id);

    if (currentPair && (currentPair.left.id === id || currentPair.right.id === id)) {
      currentPair = null;
    }

    saveState();
    renderItemsView();
  }

  function bulkAddItemsToGroup(targetGroup, presetList, labelName) {
    const existingNames = new Set(
      state.items
        .filter((it) => it.groupId === targetGroup.id)
        .map((it) => it.name.trim().toLowerCase())
    );
    let addedCount = 0;
    let skippedCount = 0;

    presetList.forEach((s) => {
      const key = s.name.trim().toLowerCase();
      if (existingNames.has(key)) {
        skippedCount += 1;
        return;
      }
      existingNames.add(key);
      state.items.push({
        id: generateId('itm'),
        groupId: targetGroup.id,
        name: s.name,
        price: s.price ?? null,
        category: s.category || '',
        memo: s.memo || '',
        createdAt: new Date().toISOString()
      });
      addedCount += 1;
    });

    state.activeGroupId = targetGroup.id;
    currentPair = null;
    lastPairKey = null;
    saveState();
    refreshCurrentView();
    alert(`グループ「${targetGroup.name}」に${labelName}を ${addedCount}件 追加しました${skippedCount > 0 ? `（重複 ${skippedCount}件 はスキップ）` : ''}。`);
  }

  function addBulkDeskSpeakers() {
    const targetGroup = findOrCreateGroupByName('デスクスピーカー');
    bulkAddItemsToGroup(targetGroup, DESK_SPEAKER_BULK_ITEMS, 'デスクスピーカー');
  }

  function addBulkOfficeChairs() {
    const targetGroup = findOrCreateGroupByName('オフィスチェア');
    bulkAddItemsToGroup(targetGroup, OFFICE_CHAIR_BULK_ITEMS, 'オフィスチェア');
  }

  function addSampleItems() {
    const samples = [
      { name: 'Sony WF-1000XM5', price: 33000, category: '完全ワイヤレス', memo: '業界最高クラスノイキャン、軽量小型、LDAC対応' },
      { name: 'Apple AirPods Pro (第2世代)', price: 39800, category: '完全ワイヤレス', memo: 'iPhoneとの連携最強、自然な外音取り込み、空間オーディオ' },
      { name: 'Bose QuietComfort Ultra Earbuds', price: 36000, category: '完全ワイヤレス', memo: '圧倒的な静寂性と重低音、装着感が安定' },
      { name: 'Sennheiser MOMENTUM True Wireless 4', price: 42000, category: '完全ワイヤレス', memo: '解像度の高い高音質、バッテリー最大7.5時間' },
      { name: 'Technics EAH-AZ80', price: 36600, category: '完全ワイヤレス', memo: '3台マルチポイント対応、クリアな通話品質と自然な音場' },
      { name: 'Anker Soundcore Liberty 4 NC', price: 12990, category: '完全ワイヤレス', memo: '高コスパ、最大50時間再生、普段使いに十分なノイキャン' },
      { name: 'JBL TOUR PRO 2', price: 29700, category: '完全ワイヤレス', memo: 'スマートタッチディスプレイ搭載ケース、迫力あるサウンド' },
      { name: 'Audio-Technica ATH-TWX9', price: 31000, category: '完全ワイヤレス', memo: '深紫外線除菌機能付きケース、繊細な中高音' },
      { name: 'Beats Studio Buds +', price: 24800, category: '完全ワイヤレス', memo: 'スケルトンデザイン、Apple/Android両対応のワンタッチ接続' },
      { name: 'Nothing Ear (a)', price: 14800, category: '完全ワイヤレス', memo: '独特のデザイン、軽量でコスパ優秀、ChatGPT連携' }
    ];
    const targetGroup = getActiveGroup();
    bulkAddItemsToGroup(targetGroup, samples, 'イヤホンサンプル');
  }

  function renderDataView() {
    const listEl = document.getElementById('history-list');
    const activeItems = getActiveItems();
    const activeComparisons = getActiveComparisons();
    const itemMap = new Map(activeItems.map((item) => [item.id, item.name]));
    const recent = activeComparisons.slice(-30).reverse();

    if (recent.length === 0) {
      listEl.innerHTML = '<li>このグループの比較履歴はまだありません。</li>';
      return;
    }

    listEl.innerHTML = recent
      .map((c) => {
        const leftName = escapeHtml(itemMap.get(c.leftId) || '(削除済み)');
        const rightName = escapeHtml(itemMap.get(c.rightId) || '(削除済み)');
        let outcome = '';
        if (c.result === 'left') outcome = `<strong>${leftName}</strong> ＞ ${rightName}`;
        else if (c.result === 'right') outcome = `${leftName} ＜ <strong>${rightName}</strong>`;
        else outcome = `${leftName} ＝ ${rightName}（同等）`;

        const dateStr = c.timestamp ? new Date(c.timestamp).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
        return `<li><span>${outcome}</span><small style="color: var(--text-muted);">${dateStr}</small></li>`;
      })
      .join('');
  }

  function buildExportPayload() {
    return {
      app: 'pairwise-product-ranking',
      version: 2,
      exportedAt: new Date().toISOString(),
      activeGroupId: state.activeGroupId,
      groups: state.groups,
      items: state.items,
      comparisons: state.comparisons
    };
  }

  function exportJsonData() {
    const jsonStr = JSON.stringify(buildExportPayload(), null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    const dateTag = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `product-ranking-backup-${dateTag}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function copyJsonToClipboard() {
    const jsonStr = JSON.stringify(buildExportPayload(), null, 2);
    try {
      await navigator.clipboard.writeText(jsonStr);
      alert('バックアップ用JSONをクリップボードにコピーしました。');
    } catch (err) {
      document.getElementById('textarea-import-json').value = jsonStr;
      alert('下のテキスト欄にJSONを出力しました。全選択してコピーしてください。');
    }
  }

  function restoreFromJsonString(jsonStr) {
    try {
      const parsed = JSON.parse(jsonStr);
      if (!parsed || !Array.isArray(parsed.items) || !Array.isArray(parsed.comparisons)) {
        throw new Error('JSONの形式が正しくありません。');
      }

      const restoredGroups = Array.isArray(parsed.groups) && parsed.groups.length > 0
        ? parsed.groups
            .filter((g) => g && typeof g.id === 'string' && typeof g.name === 'string')
            .map((g) => ({ id: g.id, name: g.name }))
        : [{ id: DEFAULT_GROUP_ID, name: 'デフォルト' }];

      const defaultGid = restoredGroups[0].id;
      const validGroupIds = new Set(restoredGroups.map((g) => g.id));

      const validItems = parsed.items
        .filter((it) => it && typeof it.id === 'string' && typeof it.name === 'string')
        .map((it) => ({
          id: it.id,
          groupId: it.groupId && validGroupIds.has(it.groupId) ? it.groupId : defaultGid,
          name: it.name,
          price: it.price ?? null,
          category: it.category || '',
          memo: it.memo || '',
          createdAt: it.createdAt || new Date().toISOString()
        }));

      const itemGroupMap = new Map(validItems.map((it) => [it.id, it.groupId]));
      const validComparisons = parsed.comparisons.filter(
        (c) =>
          c &&
          itemGroupMap.has(c.leftId) &&
          itemGroupMap.has(c.rightId) &&
          itemGroupMap.get(c.leftId) === itemGroupMap.get(c.rightId) &&
          c.leftId !== c.rightId &&
          ['left', 'right', 'draw'].includes(c.result)
      ).map((c) => ({
        ...c,
        groupId: itemGroupMap.get(c.leftId)
      }));

      state.groups = restoredGroups;
      state.activeGroupId = parsed.activeGroupId && validGroupIds.has(parsed.activeGroupId)
        ? parsed.activeGroupId
        : defaultGid;
      state.items = validItems;
      state.comparisons = validComparisons;
      currentPair = null;
      lastPairKey = null;
      saveState();
      refreshCurrentView();
      alert(`復元が完了しました（グループ: ${restoredGroups.length}件、商品: ${validItems.length}件、比較履歴: ${validComparisons.length}件）。`);
    } catch (err) {
      alert(`復元に失敗しました: ${err.message}`);
    }
  }

  function init() {
    loadState();
    ensureGroupsIntegrity();
    renderGroupBar();
    updateBadge();

    document.getElementById('select-active-group').addEventListener('change', (e) => switchGroup(e.target.value));
    document.getElementById('btn-add-group').addEventListener('click', addNewGroup);
    document.getElementById('btn-rename-group').addEventListener('click', renameActiveGroup);
    document.getElementById('btn-delete-group').addEventListener('click', deleteActiveGroup);

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => window.switchTab(btn.dataset.tab));
    });

    document.getElementById('btn-win-left').addEventListener('click', () => recordComparison('left'));
    document.getElementById('btn-win-right').addEventListener('click', () => recordComparison('right'));
    document.getElementById('btn-draw').addEventListener('click', () => recordComparison('draw'));
    document.getElementById('btn-skip').addEventListener('click', () => recordComparison('skip'));
    document.getElementById('btn-next-pair').addEventListener('click', () => {
      pickNextPair(true);
      renderCompareView();
    });
    document.getElementById('btn-undo').addEventListener('click', undoLastComparison);

    document.getElementById('btn-start-manual-pair').addEventListener('click', () => {
      const leftId = document.getElementById('select-left-item').value;
      const rightId = document.getElementById('select-right-item').value;
      setManualPair(leftId, rightId);
    });

    document.getElementById('recommended-battles-list').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-left-id][data-right-id]');
      if (!btn) return;
      setManualPair(btn.dataset.leftId, btn.dataset.rightId);
    });

    document.getElementById('item-form').addEventListener('submit', handleItemFormSubmit);
    document.getElementById('btn-cancel-edit').addEventListener('click', resetItemForm);
    document.getElementById('btn-bulk-speakers').addEventListener('click', addBulkDeskSpeakers);
    document.getElementById('btn-bulk-chairs').addEventListener('click', addBulkOfficeChairs);
    document.getElementById('btn-load-sample').addEventListener('click', addSampleItems);

    document.getElementById('items-list').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const { action, id } = btn.dataset;
      if (action === 'edit') startEditItem(id);
      if (action === 'delete') deleteItem(id);
    });

    document.getElementById('btn-export-json').addEventListener('click', exportJsonData);
    document.getElementById('btn-copy-json').addEventListener('click', copyJsonToClipboard);

    document.getElementById('input-import-file').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        restoreFromJsonString(ev.target.result);
        e.target.value = '';
      };
      reader.readAsText(file);
    });

    document.getElementById('btn-import-text').addEventListener('click', () => {
      const txt = document.getElementById('textarea-import-json').value.trim();
      if (!txt) {
        alert('JSONテキストを貼り付けてください。');
        return;
      }
      restoreFromJsonString(txt);
    });

    document.getElementById('btn-clear-history').addEventListener('click', () => {
      const group = getActiveGroup();
      if (!confirm(`グループ「${group.name}」の比較履歴のみをすべてリセットしますか？`)) return;
      state.comparisons = state.comparisons.filter((c) => c.groupId !== state.activeGroupId);
      saveState();
      renderDataView();
    });

    document.getElementById('btn-reset-all').addEventListener('click', () => {
      if (!confirm('すべてのグループの商品データと比較履歴を完全に削除しますか？この操作は取り消せません。')) return;
      state = {
        activeGroupId: DEFAULT_GROUP_ID,
        groups: [{ id: DEFAULT_GROUP_ID, name: 'デフォルト' }],
        items: [],
        comparisons: []
      };
      currentPair = null;
      lastPairKey = null;
      saveState();
      refreshCurrentView();
    });

    renderCompareView();
    renderItemsView();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
