async function saveOptions(e) {
  e.preventDefault();

  const tabsToKeepOpen = Number(
    document.getElementById('tabsToKeepOpen').value
  );
  const closeNewTabs = document.getElementById('closeNewTabs').checked;
  const frequency = Number(document.getElementById('frequency').value);
  const discardAmount = Number(document.getElementById('discardAmount').value);
  const useDynamicFrequency =
    Number(document.getElementById('frequency').value) === 1 ? true : false;

  const options = {
    tabsToKeepOpen,
    closeNewTabs,
    frequency,
    discardAmount,
    useDynamicFrequency,
  };

  browser.storage.sync.set(options);
}

async function loadOptions() {
  const options = await browser.storage.sync.get();
  document.getElementById('tabsToKeepOpen').value =
    options.tabsToKeepOpen ?? 20;
  document.getElementById('closeNewTabs').checked = options.closeNewTabs;
  document.getElementById('frequency').value = options.frequency ?? "1";
  document.getElementById('discardAmount').value = options.discardAmount ?? "0.5";

  showNextRun(options);
}

let countdownTimer;

function showNextRun({ nextRun, paused }) {
  clearTimeout(countdownTimer);
  const status = document.getElementById('nextIteration');
  const now = Date.now();
  document.getElementById('pause').textContent = paused ? 'Resume' : 'Pause';

  if (paused) {
    status.textContent = 'Paused';
  } else if (!Number.isFinite(nextRun) || nextRun <= 0 || isNaN(new Date(nextRun).getTime())) {
    status.textContent = 'Next run time unavailable';
  } else if (nextRun <= now) {
    status.textContent = 'Next run is due';
  } else {
    const remaining = nextRun - now;
    const minutes = Math.ceil(remaining / 60000);
    status.textContent = `Next run in ${minutes} minute${minutes === 1 ? '' : 's'}`;
    // Refresh at the next minute boundary without polling sync storage.
    countdownTimer = setTimeout(
      () => showNextRun({ nextRun, paused }),
      remaining - (minutes - 1) * 60000
    );
  }
}

browser.storage.onChanged.addListener(async (changes, area) => {
  if (area === 'sync' && (changes.nextRun || changes.paused)) {
    showNextRun(await browser.storage.sync.get(['nextRun', 'paused']));
  }
});

async function pauseGrind() {
  const options = await browser.storage.sync.get();
  options.paused = !options.paused;
  await browser.storage.sync.set({ paused: options.paused });
  browser.runtime.sendMessage({
    type: 'pauseGrind',
    paused: options.paused,
  });
}

document.addEventListener('DOMContentLoaded', loadOptions);
document
  .getElementById('configuration')
  .addEventListener('submit', saveOptions);
document.getElementById('pause').addEventListener('click', pauseGrind);
