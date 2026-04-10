const STORAGE_KEY = 'careCompanionEntries';

const form = document.getElementById('entry-form');
const entriesList = document.getElementById('entries-list');
const summaryOutput = document.getElementById('summary-output');
const generateButton = document.getElementById('generate-report');
const downloadButton = document.getElementById('download-report');
const clearButton = document.getElementById('clear-entries');

const inputs = {
  date: document.getElementById('entry-date'),
  pain: document.getElementById('pain-level'),
  mobility: document.getElementById('mobility'),
  wound: document.getElementById('wound-status'),
  temperature: document.getElementById('temperature'),
  mood: document.getElementById('mood'),
  notes: document.getElementById('notes'),
};

const loadEntries = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    console.error('Could not load entries', error);
    return [];
  }
};

const saveEntries = (entries) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
};

const createCard = (entry) => {
  const card = document.createElement('div');
  card.className = 'entry-card';
  card.innerHTML = `
    <h3>${entry.date} · Pain ${entry.pain}/10</h3>
    <div class="entry-meta">
      <div><strong>Mobility:</strong> ${entry.mobility}</div>
      <div><strong>Wound:</strong> ${entry.wound}</div>
      <div><strong>Temp:</strong> ${entry.temperature}°C</div>
      <div><strong>Mood:</strong> ${entry.mood}</div>
    </div>
    <p class="entry-notes">${entry.notes || 'No additional notes.'}</p>
  `;
  return card;
};

const refreshEntries = () => {
  const entries = loadEntries();
  entriesList.innerHTML = '';
  if (!entries.length) {
    entriesList.innerHTML = '<p style="color: var(--muted);">No entries yet. Add today\'s recovery log.</p>';
    return;
  }
  entries
    .slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .forEach((entry) => {
      entriesList.appendChild(createCard(entry));
    });
};

const summarizeEntries = (entries) => {
  if (!entries.length) {
    return 'No daily logs found. Add entries to generate a recovery summary report.';
  }

  const average = (values) => (values.reduce((sum, v) => sum + Number(v), 0) / values.length).toFixed(1);

  const painAvg = average(entries.map((entry) => entry.pain));
  const temperatureAvg = average(entries.map((entry) => entry.temperature));

  const countBy = (key) =>
    entries.reduce((acc, entry) => {
      acc[entry[key]] = (acc[entry[key]] || 0) + 1;
      return acc;
    }, {});

  const woundCounts = countBy('wound');
  const mobilityCounts = countBy('mobility');
  const moodCounts = countBy('mood');

  const oldest = entries
    .slice()
    .sort((a, b) => new Date(a.date) - new Date(b.date))[0].date;
  const newest = entries
    .slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date))[0].date;

  const buildCounts = (counts) =>
    Object.entries(counts)
      .map(([label, count]) => `${label}: ${count}`)
      .join('\n      ');

  const report = [
    `CareCompanion Recovery Summary`,
    `Date range: ${oldest} — ${newest}`,
    `Total entries: ${entries.length}`,
    `Average pain level: ${painAvg}/10`,
    `Average temperature: ${temperatureAvg}°C`,
    ``,
    `Wound status overview:`,
    `  ${buildCounts(woundCounts)}`,
    ``,
    `Mobility progress:`,
    `  ${buildCounts(mobilityCounts)}`,
    ``,
    `Mood and energy overview:`,
    `  ${buildCounts(moodCounts)}`,
    ``,
    `Recent notes:`,
    ...entries
      .slice()
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 4)
      .map((entry) => `  ${entry.date}: ${entry.notes || 'No notes.'}`),
  ];

  return report.join('\n');
};

const updateReport = () => {
  const entries = loadEntries();
  summaryOutput.textContent = summarizeEntries(entries);
};

const resetForm = () => {
  form.reset();
  inputs.date.value = new Date().toISOString().slice(0, 10);
};

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const entry = {
    date: inputs.date.value,
    pain: inputs.pain.value,
    mobility: inputs.mobility.value,
    wound: inputs.wound.value,
    temperature: inputs.temperature.value,
    mood: inputs.mood.value,
    notes: inputs.notes.value.trim(),
  };

  const entries = loadEntries();
  const existingIndex = entries.findIndex((item) => item.date === entry.date);

  if (existingIndex >= 0) {
    entries[existingIndex] = entry;
  } else {
    entries.push(entry);
  }

  saveEntries(entries);
  refreshEntries();
  updateReport();
  resetForm();
});

generateButton.addEventListener('click', updateReport);

downloadButton.addEventListener('click', () => {
  const content = summaryOutput.textContent;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `carecompanion-summary-${new Date().toISOString().slice(0, 10)}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
});

clearButton.addEventListener('click', () => {
  if (confirm('Clear all logged entries? This action cannot be undone.')) {
    localStorage.removeItem(STORAGE_KEY);
    refreshEntries();
    updateReport();
  }
});

const init = () => {
  inputs.date.value = new Date().toISOString().slice(0, 10);
  refreshEntries();
  updateReport();
};

init();
