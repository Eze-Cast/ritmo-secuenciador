class Sonidos {
  static ESCALA = [0, 3, 5, 7, 10, 12];

  constructor() {
    this.contexto = new AudioContext();
    this.salida = this.contexto.createDynamicsCompressor();
    this.salida.threshold.value = -14;
    this.salida.ratio.value = 5;

    this.volumen = this.contexto.createGain();
    this.volumen.gain.value = 0.55;
    this.volumen.connect(this.salida).connect(this.contexto.destination);

    this.eco = this.contexto.createDelay(1);
    this.eco.delayTime.value = 0.27;
    const regreso = this.contexto.createGain();
    regreso.gain.value = 0.32;
    this.eco.connect(regreso).connect(this.eco);
    regreso.connect(this.volumen);

    this.ruido = this.crearRuido();
  }

  crearRuido() {
    const { sampleRate } = this.contexto;
    const memoria = this.contexto.createBuffer(1, sampleRate, sampleRate);
    const canal = memoria.getChannelData(0);
    for (let i = 0; i < canal.length; i += 1) canal[i] = Math.random() * 2 - 1;
    return memoria;
  }

  envolvente(momento, volumen, duracion) {
    const ganancia = this.contexto.createGain();
    ganancia.gain.setValueAtTime(0.0001, momento);
    ganancia.gain.exponentialRampToValueAtTime(volumen, momento + 0.003);
    ganancia.gain.exponentialRampToValueAtTime(0.0001, momento + duracion);
    ganancia.connect(this.volumen);
    return ganancia;
  }

  tono(momento, { tipo, desde, hasta = desde, caida = 0.1, duracion, volumen }) {
    const oscilador = this.contexto.createOscillator();
    const ganancia = this.envolvente(momento, volumen, duracion);

    oscilador.type = tipo;
    oscilador.frequency.setValueAtTime(desde, momento);
    oscilador.frequency.exponentialRampToValueAtTime(hasta, momento + caida);
    oscilador.connect(ganancia);
    oscilador.start(momento);
    oscilador.stop(momento + duracion);
    return { oscilador, ganancia };
  }

  soplo(momento, { filtro, frecuencia, calidad = 1, duracion, volumen }) {
    const fuente = this.contexto.createBufferSource();
    const tamiz = this.contexto.createBiquadFilter();

    fuente.buffer = this.ruido;
    tamiz.type = filtro;
    tamiz.frequency.value = frecuencia;
    tamiz.Q.value = calidad;
    fuente.connect(tamiz).connect(this.envolvente(momento, volumen, duracion));
    fuente.start(momento, Math.random() * 0.4);
    fuente.stop(momento + duracion);
  }

  bombo(momento) {
    this.tono(momento, { tipo: "sine", desde: 165, hasta: 44, caida: 0.11, duracion: 0.42, volumen: 1 });
    this.soplo(momento, { filtro: "lowpass", frecuencia: 2600, duracion: 0.02, volumen: 0.3 });
  }

  caja(momento) {
    this.tono(momento, { tipo: "triangle", desde: 235, hasta: 170, duracion: 0.14, volumen: 0.42 });
    this.soplo(momento, { filtro: "highpass", frecuencia: 1500, duracion: 0.2, volumen: 0.5 });
  }

  palma(momento) {
    [0, 0.012, 0.024].forEach((retraso, i) => {
      this.soplo(momento + retraso, {
        filtro: "bandpass",
        frecuencia: 1300,
        calidad: 1.4,
        duracion: i === 2 ? 0.17 : 0.02,
        volumen: 0.75,
      });
    });
  }

  platillo(momento) {
    this.soplo(momento, { filtro: "highpass", frecuencia: 8200, duracion: 0.05, volumen: 0.3 });
  }

  guiro(momento) {
    for (let i = 0; i < 7; i += 1) {
      this.soplo(momento + i * 0.013, {
        filtro: "bandpass",
        frecuencia: 3600 + i * 240,
        calidad: 5,
        duracion: 0.012,
        volumen: 0.42,
      });
    }
  }

  cencerro(momento) {
    [562, 845].forEach((desde) => {
      this.tono(momento, { tipo: "square", desde, duracion: 0.2, volumen: 0.1 });
    });
  }

  bajo(momento, nota) {
    const desde = 55 * 2 ** (Sonidos.ESCALA[nota] / 12);
    this.tono(momento, { tipo: "triangle", desde, duracion: 0.34, volumen: 0.75 });
    this.tono(momento, { tipo: "sine", desde: desde * 2, duracion: 0.12, volumen: 0.16 });
  }

  melodia(momento, nota) {
    const desde = 440 * 2 ** (Sonidos.ESCALA[nota] / 12);
    const { ganancia } = this.tono(momento, { tipo: "triangle", desde, duracion: 0.3, volumen: 0.24 });
    this.tono(momento, { tipo: "sine", desde: desde * 2, duracion: 0.14, volumen: 0.07 });
    ganancia.connect(this.eco);
  }
}
