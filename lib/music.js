// Schedule against the audio clock so frame-rate changes don't alter tempo.
export function soundtrack(ac, master, mode) {
  const bus = ac.createGain();
  bus.connect(master);
  const lead = [
    [76,0,71,74,76,0,79,0], [81,79,76,0,74,0,71,0],
    [72,0,76,79,83,0,81,79], [74,0,71,0,69,71,74,0],
    [76,0,83,0,81,79,76,74], [72,0,67,0,72,76,79,0],
    [69,72,76,0,81,0,79,76], [74,71,0,74,78,0,71,0]
  ];
  function note(key, time, duration, wave, volume) {
    const osc = ac.createOscillator(), env = ac.createGain();
    osc.type = wave;
    osc.frequency.value = 440 * 2 ** ((key - 69) / 12);
    env.gain.setValueAtTime(0,time);
    env.gain.linearRampToValueAtTime(volume,time + .006);
    env.gain.exponentialRampToValueAtTime(.0001,time + duration);
    osc.connect(env).connect(bus);
    osc.start(time);
    osc.stop(time + duration);
  }
  let step = 0, next = 0;
  setInterval(() => {
    const state = mode();
    const active = !document.hidden && state !== 'pause' && state !== 'off';
    bus.gain.setTargetAtTime(active ? 1 : 0,ac.currentTime,.015);
    if (!active || ac.state !== 'running') return;
    const flying = state === 'play';
    next = Math.max(next,ac.currentTime);
    while (next < ac.currentTime + .12) {
      const bar = step >> 3, beat = step % 8;
      const bass = [40,43,36,38,40,36,33,38][bar];
      const pitch = lead[bar][beat];
      if (pitch) note(pitch,next,.28,'square',.043);
      if (!(beat % 2)) note(bass + (beat === 6 ? 7 : 0),next,.33,'triangle',.16);
      if (flying) {
        note(bass + [24,31,36,31][beat%4],next,.09,'square',.021);
        note(beat%2 ? 99 : 34,next,.05,'triangle',beat%2 ? .024 : .13);
      }
      next += flying ? .145 : .2;
      step = (step + 1) % 64;
    }
  },50);
}
