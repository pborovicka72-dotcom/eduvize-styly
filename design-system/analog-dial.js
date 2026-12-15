// One dial drawing and one size rule for the day output and school overview.
export function createAnalogDial({id, className = ''} = {}) {
  const dial = document.createElement('div');
  dial.className = ['edu-analog-dial', className].filter(Boolean).join(' ');
  if (id) dial.id = id;
  dial.setAttribute('role', 'img');
  dial.setAttribute('aria-label', 'Aktuální čas');
  for (const number of [12, 3, 6, 9]) {
    const label = document.createElement('span');
    label.className = `edu-analog-dial__number edu-analog-dial__number--${number}`;
    label.textContent = number;
    dial.append(label);
  }
  for (const hour of [1, 2, 4, 5, 7, 8, 10, 11]) {
    const tick = document.createElement('i');
    tick.className = 'edu-analog-dial__tick';
    tick.style.setProperty('--dial-angle', `${hour * 30}deg`);
    dial.append(tick);
  }
  for (const kind of ['hour', 'minute', 'second']) {
    const hand = document.createElement('i');
    hand.className = `edu-analog-dial__hand edu-analog-dial__hand--${kind}`;
    dial.append(hand);
  }
  // The actual dial width matters, including narrow kiosk segments.
  const resize = new ResizeObserver(() => {
    dial.dataset.showTicks = dial.getBoundingClientRect().width >= 160 ? 'true' : 'false';
  });
  resize.observe(dial);
  dial.cleanup = () => resize.disconnect();
  return dial;
}

export function updateAnalogDial(dial, time) {
  if (!dial) return;
  dial.setAttribute('aria-label', `Aktuální čas ${time}`);
  const [hour, minute, second] = time.split(':').map(Number);
  for (const [kind, angle] of [
    ['hour', (hour % 12) * 30 + minute / 2 + second / 120],
    ['minute', minute * 6 + second / 10],
    ['second', second * 6]
  ]) dial.querySelector(`.edu-analog-dial__hand--${kind}`).style.transform = `rotate(${angle}deg)`;
}
