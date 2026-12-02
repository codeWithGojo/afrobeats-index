const assert = require('node:assert/strict');
const test = require('node:test');
const { chartTable, streamRows } = require('../lib/ranking-ui.cjs');
const { sources } = require('../music-embed.js');
const chart = require('../data/nigeria-top100.json');
const catalogue = require('../data/stream-counter.json');

// New chart entries often have no matched recording yet. Those rows show no play button (never a wrong one),
// and each published chart must stay mostly playable. Add IDs for new songs in data/music-playback.json.
const MIN_PLAYABLE = 0.8;
function checkPlayback(html, rows, label) {
  const found = [...html.matchAll(/<tr data-chart-search=.*?<\/tr>/g)];
  assert.equal(found.length, rows.length, label);
  let playable = 0;
  const missing = [];
  for (const [index, [row]] of found.entries()) {
    const media = row.match(/data-music-provider="([^"]+)" data-music-id="([^"]+)"/);
    if (media) { assert.ok(sources({ provider: media[1], id: media[2] }), label + ' · ' + rows[index][1]); playable++; }
    else { assert.ok(!row.includes('data-music-provider'), label + ' · ' + rows[index][1]); missing.push(rows[index][1]); }
  }
  if (missing.length) console.log(label + ': no playback for ' + missing.join(', '));
  assert.ok(playable / rows.length >= MIN_PLAYABLE, label + ': only ' + playable + ' of ' + rows.length + ' rows playable');
}

test('the published Nigeria Top 100 has exact provider embeds (unmatched new entries show no player)', () => {
  checkPlayback(chartTable(chart, 'songs', true), chart.rows, 'Nigeria Top 100');
  assert.equal(chart.rows.length, 100);
});

test('all stream catalogue songs have playable Spotify recording IDs', () => {
  for (const row of catalogue.rows.filter(row => row.type === 'songs')) {
    assert.ok(sources({ provider: 'spotify', id: row.spotifyId }), row.title);
  }
  const sample = catalogue.rows.find(row => row.type === 'songs');
  assert.match(streamRows([sample]), /data-music-provider="spotify"/);
});

test('every published TurnTable song chart has exact provider embeds (unmatched new entries show no player)', () => {
  const charts = require('../data/turntable-categories.json');
  for (const chart of charts.filter(chart => chart.entryLabel === 'Song / artist')) {
    checkPlayback(chartTable(chart, 'entries', true), chart.rows, chart.slug);
  }
});
