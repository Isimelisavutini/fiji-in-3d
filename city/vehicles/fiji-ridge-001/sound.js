/*
  Fiji Ridge 001: the electric motor hum from the user's page (a soft sine tone whose pitch rises
  with speed). Browsers only allow sound after a tap or key press, so it starts off; the page's surf
  sound stays with the page (the city has its own sea).
*/
export function createMotorSound() {
  let audioCtx = null, motorOsc = null, motorGain = null, on = false;

  function initAudio() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
    motorOsc = audioCtx.createOscillator();
    motorOsc.type = 'sine';
    motorOsc.frequency.value = 110;
    motorGain = audioCtx.createGain();
    motorGain.gain.value = 0.0;
    motorOsc.connect(motorGain);
    motorGain.connect(audioCtx.destination);
    motorOsc.start();
  }

  return {
    get on() { return on; },
    toggle() {
      try {
        if (!audioCtx) initAudio();
        on = !on;
        if (on) audioCtx.resume(); else audioCtx.suspend();
      } catch (err) {
        console.warn('Web Audio unavailable:', err); on = false;
      }
      return on;
    },
    update(dt, kmh, driving) {
      if (!on || !motorGain) return;
      motorGain.gain.value += ((driving ? 0.032 : 0.0) - motorGain.gain.value) * Math.min(1, dt * 3.0);
      motorOsc.frequency.value = 95 + Math.min(kmh, 140) * 2.2;
    },
    stop() { if (audioCtx) audioCtx.close().catch(() => {}); audioCtx = null; on = false; },
  };
}
