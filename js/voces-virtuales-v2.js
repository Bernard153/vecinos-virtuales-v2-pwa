// ============================================================
// 🎤 VOCES VIRTUALES V2 — Estudio de Creación + Ensayo
// Integración: Código IA Frontend + Correcciones Cloudflare
// ============================================================

window.VV_VOCES_V2 = {
    // Estado
    audioTrackBlobURL: null,
    lrcLineas: [],
    isLRC: false,
    mediaRecorder: null,
    fragmentosVideo: [],
    streamCamaraMicro: null,
    videoGrabadoBlob: null,
    currentMode: 'crear', // 'crear' | 'ensayo'
    currentTrack: null,
    parentVideo: null,

    // ============================================================
    // INICIALIZACIÓN
    // ============================================================
    init: function() {
        this.bindEvents();
        console.log('🎤 Voces Virtuales V2 inicializado');
    },

    bindEvents: function() {
        const self = this;

        // --- TAB 1: CREAR ---
        const fileAudio = document.getElementById('vv-upload-audio');
        const fileLetra = document.getElementById('vv-upload-letra');
        const btnCargar = document.getElementById('vv-btn-cargar-estudio');
        const audioComponent = document.getElementById('vv-pista-audio');

        if (fileAudio && btnCargar) {
            fileAudio.addEventListener('change', () => {
                if (fileAudio.files.length > 0) {
                    btnCargar.disabled = false;
                    btnCargar.style.background = "#34c759";
                }
            });
        }

        if (btnCargar) {
            btnCargar.addEventListener('click', () => {
                const txtFile = fileLetra && fileLetra.files[0] ? fileLetra.files[0] : null;
                self.loadLocalTrack(fileAudio.files[0], txtFile);
            });
        }

        if (audioComponent) {
            audioComponent.addEventListener('timeupdate', () => {
                self.sincronizarLetras(audioComponent.currentTime);
            });
        }

        const btnRec = document.getElementById('vv-btn-rec-action');
        if (btnRec) {
            btnRec.addEventListener('click', () => {
                if (!self.mediaRecorder || self.mediaRecorder.state === "inactive") {
                    self.startRecording();
                } else {
                    self.stopRecording();
                }
            });
        }

        const btnDescartar = document.getElementById('vv-btn-descartar');
        if (btnDescartar) {
            btnDescartar.addEventListener('click', () => self.discardRecording());
        }

        const btnPublicar = document.getElementById('vv-btn-publicar');
        if (btnPublicar) {
            btnPublicar.addEventListener('click', () => {
                const titulo = document.getElementById('vv-input-titulo-obra').value.trim();
                const checkbox = document.getElementById('vv-check-derechos').checked;
                self.publishOriginal(titulo, checkbox);
            });
        }

        // --- TABS ---
        const btnIrEnsayo = document.getElementById('vv-btn-ir-ensayo');
        const btnVolverCrear = document.getElementById('vv-btn-volver-crear');
        
        if (btnIrEnsayo) {
            btnIrEnsayo.addEventListener('click', () => self.switchTab('ensayo'));
        }
        if (btnVolverCrear) {
            btnVolverCrear.addEventListener('click', () => self.switchTab('crear'));
        }

        // --- TAB 2: ENSAYO ---
        const btnSearch = document.getElementById('vv-btn-search-youtube');
        if (btnSearch) {
            btnSearch.addEventListener('click', () => self.searchYouTube());
        }

        const inputSearch = document.getElementById('vv-input-search-youtube');
        if (inputSearch) {
            inputSearch.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') self.searchYouTube();
            });
        }

        const btnRecEnsayo = document.getElementById('vv-btn-rec-ensayo');
        if (btnRecEnsayo) {
            btnRecEnsayo.addEventListener('click', () => {
                if (!self.mediaRecorder || self.mediaRecorder.state === "inactive") {
                    self.startPracticeRecording();
                } else {
                    self.stopPracticeRecording();
                }
            });
        }

        const btnGuardarEnsayo = document.getElementById('vv-btn-guardar-ensayo');
        if (btnGuardarEnsayo) {
            btnGuardarEnsayo.addEventListener('click', () => self.savePracticeRecording());
        }

        const btnDescartarEnsayo = document.getElementById('vv-btn-descartar-ensayo');
        if (btnDescartarEnsayo) {
            btnDescartarEnsayo.addEventListener('click', () => self.discardPracticeRecording());
        }
    },

    switchTab: function(tab) {
        const tabCrear = document.getElementById('vv-tab-crear');
        const tabEnsayo = document.getElementById('vv-tab-ensayo');
        
        if (tab === 'ensayo') {
            if (tabCrear) tabCrear.classList.add('oculto');
            if (tabEnsayo) tabEnsayo.classList.remove('oculto');
            this.currentMode = 'ensayo';
        } else {
            if (tabEnsayo) tabEnsayo.classList.add('oculto');
            if (tabCrear) tabCrear.classList.remove('oculto');
            this.currentMode = 'crear';
        }
    },

    // ============================================================
    // TAB 1: MODO ARTISTA — Cargar pista local
    // ============================================================
        loadLocalTrack: function(audioFile, lrcFile) {
        if (!audioFile) return;
        const self = this;

        // Limpiar AudioContext anterior
        if (this.audioContext) {
            try { this.audioContext.close(); } catch(e) {}
            this.audioContext = null;
            this.musicSource = null;
            this.micGain = null;
            this.musicGain = null;
        }

        // Reemplazar audio element para poder crear nuevo MediaElementSource
        const oldAudio = document.getElementById('vv-pista-audio');
        if (oldAudio) {
            const newAudio = document.createElement('audio');
            newAudio.id = 'vv-pista-audio';
            newAudio.controls = true;
            oldAudio.parentNode.replaceChild(newAudio, oldAudio);
        }

        const readerAudio = new FileReader();
        readerAudio.onload = function(e) {
            self.audioTrackBlobURL = URL.createObjectURL(new Blob([e.target.result], {type: audioFile.type}));
            const audioComponent = document.getElementById('vv-pista-audio');
            if (audioComponent) audioComponent.src = self.audioTrackBlobURL;

            document.getElementById('vv-zona-subida').classList.add('oculto');
            document.getElementById('vv-zona-grabacion').classList.remove('oculto');
        };
        readerAudio.readAsArrayBuffer(audioFile);

        if (lrcFile) {
            const readerLetra = new FileReader();
            readerLetra.onload = function(e) {
                const texto = e.target.result;
                if (lrcFile.name.toLowerCase().endsWith('.lrc')) {
                    self.parsearLRC(texto);
                } else {
                    self.isLRC = false;
                    const container = document.getElementById('vv-letra-container');
                    if (container) container.innerHTML = texto.replace(/\n/g, '<br>');
                }
            };
            readerLetra.readAsText(lrcFile);
        } else {
            this.isLRC = false;
            const container = document.getElementById('vv-letra-container');
            if (container) container.innerHTML = "Canción Original<br>(Sin letra sincronizada)";
        }
    },


    parsearLRC: function(texto) {
        this.lrcLineas = [];
        this.isLRC = true;
        const lineas = texto.split('\n');
        const regexTiempo = /\[(\d{2}):(\d{2})\.(\d{2,3})\]/;

        lineas.forEach(linea => {
            const match = regexTiempo.exec(linea);
            if (match) {
                const minutos = parseInt(match[1]);
                const segundos = parseInt(match[2]);
                const milisegundos = parseInt(match[3]);
                const divisorMs = match[3].length === 2 ? 100 : 1000;
                const tiempoTotal = (minutos * 60) + segundos + (milisegundos / divisorMs);
                const textoLinea = linea.replace(regexTiempo, '').trim();
                this.lrcLineas.push({ tiempo: tiempoTotal, texto: textoLinea });
            }
        });

        if (this.lrcLineas.length > 0) {
            const container = document.getElementById('vv-letra-container');
            if (container) container.innerHTML = `<span class="linea-activa">${this.lrcLineas[0].texto}</span>`;
        }
    },

    sincronizarLetras: function(currentTime) {
        if (!this.isLRC || this.lrcLineas.length === 0) return;

        let lineaActiva = this.lrcLineas[0];
        for (let i = 0; i < this.lrcLineas.length; i++) {
            if (currentTime >= this.lrcLineas[i].tiempo) {
                lineaActiva = this.lrcLineas[i];
            } else {
                break;
            }
        }

        const container = document.getElementById('vv-letra-container');
        if (container && container.innerText !== lineaActiva.texto) {
            container.innerHTML = `<span class="linea-activa">${lineaActiva.texto}</span>`;
        }
    },
    // ============================================================
    // TAB 1: GRABACIÓN (mezcla micrófono + pista)
    // ============================================================
         startRecording: async function() {
        this.fragmentosVideo = [];
        const btnRec = document.getElementById('vv-btn-rec-action');
        const audioComponent = document.getElementById('vv-pista-audio');

        try {
            this.streamCamaraMicro = await navigator.mediaDevices.getUserMedia({
                video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } },
                audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
            });

            const camaraPreview = document.getElementById('vv-camara-preview');
            if (camaraPreview) camaraPreview.srcObject = this.streamCamaraMicro;

            // Canvas para aplicar filtros y grabar
            const canvas = document.createElement('canvas');
            canvas.width = 640;
            canvas.height = 480;
            const ctx = canvas.getContext('2d');
            if (this.currentFilter) {
                ctx.filter = this.currentFilter;
            }

            this.isRecording = true;
            const drawFrame = () => {
                if (!this.isRecording) return;
                if (camaraPreview.readyState >= 2) {
                    ctx.filter = this.currentFilter || 'none';
                    ctx.drawImage(camaraPreview, 0, 0, canvas.width, canvas.height);
                }
                requestAnimationFrame(drawFrame);
            };

            if (camaraPreview.readyState >= 2) drawFrame();
            else camaraPreview.addEventListener('playing', drawFrame, { once: true });

            const canvasStream = canvas.captureStream(24);

            // AudioContext NUEVO — baja latencia
            const audioContext = new AudioContext({ latencyHint: 'interactive' });
            this.audioContext = audioContext;
            if (audioContext.state === 'suspended') {
                await audioContext.resume();
            }
            const destination = audioContext.createMediaStreamDestination();


            // Micrófono → mezclador
            const micSource = audioContext.createMediaStreamSource(this.streamCamaraMicro);
            const micGain = audioContext.createGain();
            micGain.gain.value = parseFloat(document.getElementById('vv-vol-voz')?.value || 1.0);
            micSource.connect(micGain);
            micGain.connect(destination);
            this.micGain = micGain;

            // Pista → mezclador + altavoces
            if (audioComponent && audioComponent.src) {
                try { this.musicSource = audioContext.createMediaElementSource(audioComponent); } catch(e) { console.warn('Audio ya conectado'); }
                const musicGain = audioContext.createGain();
                musicGain.gain.value = parseFloat(document.getElementById('vv-vol-musica')?.value || 0.7);
                this.musicSource.connect(musicGain);
                musicGain.connect(destination);
                musicGain.connect(audioContext.destination);
                this.musicGain = musicGain;
            }

            // Stream combinado: canvas video + audio mezclado
            const combinedStream = new MediaStream();
            canvasStream.getVideoTracks().forEach(track => combinedStream.addTrack(track));
            destination.stream.getAudioTracks().forEach(track => combinedStream.addTrack(track));

            let opcionesCodec = { mimeType: 'video/webm;codecs=vp8,opus' };
            if (!MediaRecorder.isTypeSupported(opcionesCodec.mimeType)) {
                opcionesCodec = { mimeType: 'video/webm' };
            }
            if (!MediaRecorder.isTypeSupported(opcionesCodec.mimeType)) {
                opcionesCodec = {};
            }

            this.mediaRecorder = new MediaRecorder(combinedStream, opcionesCodec.mimeType ? opcionesCodec : undefined);
            this.opcionesCodec = opcionesCodec;

            this.mediaRecorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) this.fragmentosVideo.push(e.data);
            };

            this.mediaRecorder.onstop = () => {
                this.isRecording = false;
                this.videoGrabadoBlob = new Blob(this.fragmentosVideo, { type: this.opcionesCodec.mimeType || 'video/webm' });
                const preview = document.getElementById('vv-preview-grabacion');
                if (preview) preview.src = URL.createObjectURL(this.videoGrabadoBlob);

                document.getElementById('vv-zona-grabacion').classList.add('oculto');
                document.getElementById('vv-zona-post-grabacion').classList.remove('oculto');

                setTimeout(() => this.initTrimControls(), 200);
            };

            this.mediaRecorder.onerror = (e) => {
                console.error('MediaRecorder error:', e);
            };

            if (btnRec) btnRec.classList.add('grabando');

            if (audioComponent && audioComponent.src) {
                audioComponent.currentTime = 0;
                audioComponent.play().then(() => {
                    this.mediaRecorder.start();
                }).catch(e => {
                    console.error('Error play:', e);
                    this.mediaRecorder.start();
                });
            } else {
                this.mediaRecorder.start(100);
            }


        } catch (err) {
            console.error('Error grabación:', err);
            alert("⚠️ Fallo de cámara/micrófono: " + err.message);
        }
    },

        stopRecording: function() {
        const btnRec = document.getElementById('vv-btn-rec-action');
        if (btnRec) btnRec.classList.remove('grabando');

        this.isRecording = false;

        if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
            this.mediaRecorder.stop();
        }

        const audioComponent = document.getElementById('vv-pista-audio');
        if (audioComponent) audioComponent.pause();

        if (this.streamCamaraMicro) {
            this.streamCamaraMicro.getTracks().forEach(track => track.stop());
        }
    },


    playPreview: function() {
        const preview = document.getElementById('vv-preview-grabacion');
        if (preview && preview.src) preview.play();
    },

        discardRecording: function() {
        this.videoGrabadoBlob = null;
        this.fragmentosVideo = [];

        if (this.audioContext) {
            try { this.audioContext.close(); } catch(e) {}
            this.audioContext = null;
        }
        this.musicSource = null;
        this.micGain = null;
        this.musicGain = null;
        this.mediaRecorder = null;
        this.isRecording = false;

        // Reset filtro
        this.currentFilter = '';
        const previewCam = document.getElementById('vv-camara-preview');
        if (previewCam) previewCam.style.filter = '';
        document.querySelectorAll('.vv-filter-btn').forEach(b => b.classList.remove('active'));
        const normalBtn = document.querySelector('.vv-filter-btn');
        if (normalBtn) normalBtn.classList.add('active');

        if (this.streamCamaraMicro) {
            this.streamCamaraMicro.getTracks().forEach(track => track.stop());
            this.streamCamaraMicro = null;
        }

        const oldAudio = document.getElementById('vv-pista-audio');
        if (oldAudio) {
            const newAudio = document.createElement('audio');
            newAudio.id = 'vv-pista-audio';
            newAudio.controls = true;
            oldAudio.parentNode.replaceChild(newAudio, oldAudio);
        }

        const inputTitulo = document.getElementById('vv-input-titulo-obra');
        const checkDerechos = document.getElementById('vv-check-derechos');
        if (inputTitulo) inputTitulo.value = "";
        if (checkDerechos) checkDerechos.checked = false;

        document.getElementById('vv-zona-post-grabacion').classList.add('oculto');
        document.getElementById('vv-zona-grabacion').classList.add('oculto');
        document.getElementById('vv-zona-subida').classList.remove('oculto');
    },


    publishOriginal: async function(title, isAuthor) {
        if (!title) {
            alert("Por favor, ingresá el título de tu obra.");
            return;
        }
        if (!isAuthor) {
            alert("Debés confirmar que poseés los derechos de autor de la obra para publicarla.");
            return;
        }

        // Validar permisos
        const perms = window.VV_ROLES ? VV_ROLES.getPermissions() : {};
        if (!perms.canFullKaraoke) {
            alert("Necesitás ser vecino verificado para publicar obras. Contactá a tu administrador de barrio.");
            return;
        }

        if (!this.videoGrabadoBlob) {
            alert("No hay grabación para publicar.");
            return;
        }

        try {
            // Llamar a la función existente de upload
            if (window.VV_VOCES && VV_VOCES.uploadVideo) {
                await VV_VOCES.uploadVideo(this.videoGrabadoBlob, {
                    title: title,
                    is_original: true,
                    author_name: perms.displayRole || 'Artista',
                    track_id: null
                });
                alert('🎉 ¡Tu obra fue publicada en Voces Virtuales!');
                this.discardRecording();
            } else {
                throw new Error('Sistema de subida no disponible');
            }
        } catch (err) {
            console.error('Error publicando:', err);
            alert('Error al publicar: ' + err.message);
        }
    },

    // ============================================================
    // TAB 2: MODO ENSAYO — YouTube
    // ============================================================
    searchYouTube: async function() {
        const input = document.getElementById('vv-input-search-youtube');
        const container = document.getElementById('vv-search-results-youtube');
        if (!input || !container) return;

        const query = input.value.trim();
        if (!query) {
            container.innerHTML = '<p style="text-align:center;color:#94a3b8;">Escribí una canción para buscar</p>';
            return;
        }

        container.innerHTML = '<p style="text-align:center;color:#94a3b8;">🔍 Buscando...</p>';

        try {
            const response = await fetch(`https://youtube-proxy.cibernico01.workers.dev/youtube/search?q=${encodeURIComponent(query)}&maxResults=8`);
            const data = await response.json();

            if (data.items && data.items.length > 0) {
                this.renderYouTubeResults(container, data.items);
            } else {
                container.innerHTML = '<p style="text-align:center;color:#94a3b8;">No se encontraron resultados</p>';
            }
        } catch (err) {
            console.error('Error buscando:', err);
            container.innerHTML = '<p style="text-align:center;color:#94a3b8;">Error en la búsqueda. Intentá de nuevo.</p>';
        }
    },

    renderYouTubeResults: function(container, items) {
        container.innerHTML = items.map(item => `
            <div class="vv-youtube-result" onclick="VV_VOCES_V2.loadYouTubeTrack('${item.id.videoId}', '${item.snippet.title.replace(/'/g, "\\'")}')">
                <img src="${item.snippet.thumbnails.default.url}" alt="${item.snippet.title}" class="vv-yt-thumb">
                <div class="vv-yt-info">
                    <p class="vv-yt-title">${item.snippet.title}</p>
                    <p class="vv-yt-channel">${item.snippet.channelTitle}</p>
                </div>
            </div>
        `).join('');
    },

    loadYouTubeTrack: function(videoId, title) {
        this.currentTrack = { id: videoId, title: title };
        
        const embedContainer = document.getElementById('vv-youtube-embed');
        if (embedContainer) {
            embedContainer.innerHTML = `
                <iframe width="100%" height="200" 
                    src="https://www.youtube.com/embed/${videoId}?autoplay=0&controls=1&modestbranding=1&rel=0" 
                    frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                    allowfullscreen>
                </iframe>
            `;
        }

        const btnRec = document.getElementById('vv-btn-rec-ensayo');
        if (btnRec) btnRec.disabled = false;

        const info = document.getElementById('vv-youtube-info');
        if (info) info.innerHTML = `<p>🎵 ${title}</p><p style="font-size:0.8rem;color:#94a3b8;">Tocá Grabar cuando estés listo. Usá auriculares.</p>`;
    },

    startPracticeRecording: async function() {
        this.fragmentosVideo = [];
        const btnRec = document.getElementById('vv-btn-rec-ensayo');

        try {
            this.streamCamaraMicro = await navigator.mediaDevices.getUserMedia({
                video: { width: { ideal: 640 }, height: { ideal: 480 } },
                audio: { echoCancellation: true, noiseSuppression: true }
            });

            let opcionesCodec = { mimeType: 'video/webm;codecs=vp8,opus' };
            if (!MediaRecorder.isTypeSupported(opcionesCodec.mimeType)) {
                opcionesCodec = { mimeType: 'video/mp4' };
            }

            this.mediaRecorder = new MediaRecorder(this.streamCamaraMicro, opcionesCodec);

            this.mediaRecorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) this.fragmentosVideo.push(e.data);
            };

            this.mediaRecorder.onstop = () => {
                this.videoGrabadoBlob = new Blob(this.fragmentosVideo, { type: opcionesCodec.mimeType });
                
                const preview = document.getElementById('vv-preview-ensayo');
                if (preview) preview.src = URL.createObjectURL(this.videoGrabadoBlob);

                document.getElementById('vv-zona-grabacion-ensayo').classList.add('oculto');
                document.getElementById('vv-zona-post-ensayo').classList.remove('oculto');
            };

            if (btnRec) {
                btnRec.classList.add('grabando');
                btnRec.innerHTML = '⏹️ Detener Ensayo';
            }
            this.mediaRecorder.start(1000);

        } catch (err) {
            alert("⚠️ Error de cámara: " + err.message);
        }
    },

    stopPracticeRecording: function() {
        const btnRec = document.getElementById('vv-btn-rec-ensayo');
        if (btnRec) {
            btnRec.classList.remove('grabando');
            btnRec.innerHTML = '🔴 Grabar Mi Ensayo';
        }
        if (this.mediaRecorder) this.mediaRecorder.stop();
        if (this.streamCamaraMicro) {
            this.streamCamaraMicro.getTracks().forEach(track => track.stop());
        }
    },

    savePracticeRecording: async function() {
        if (!this.videoGrabadoBlob || !this.currentTrack) {
            alert("No hay grabación para guardar.");
            return;
        }

        const perms = window.VV_ROLES ? VV_ROLES.getPermissions() : {};
        if (!perms.canFullKaraoke) {
            alert("Necesitás ser vecino verificado para guardar ensayos.");
            return;
        }

        try {
            if (window.VV_VOCES && VV_VOCES.uploadVideo) {
                await VV_VOCES.uploadVideo(this.videoGrabadoBlob, {
                    title: `Ensayo: ${this.currentTrack.title}`,
                    is_original: false,
                    track_id: this.currentTrack.id
                });
                alert('🎤 ¡Ensayo guardado!');
                this.discardPracticeRecording();
            }
        } catch (err) {
            alert('Error: ' + err.message);
        }
    },

    discardPracticeRecording: function() {
        this.videoGrabadoBlob = null;
        this.fragmentosVideo = [];
        this.currentTrack = null;

        document.getElementById('vv-zona-post-ensayo').classList.add('oculto');
        document.getElementById('vv-zona-grabacion-ensayo').classList.remove('oculto');

        const btnRec = document.getElementById('vv-btn-rec-ensayo');
        if (btnRec) {
            btnRec.disabled = true;
            btnRec.innerHTML = '🔴 Grabar Mi Ensayo';
        }

        const embed = document.getElementById('vv-youtube-embed');
        if (embed) embed.innerHTML = '';

        const info = document.getElementById('vv-youtube-info');
        if (info) info.innerHTML = '<p style="color:#94a3b8;">Buscá una canción arriba para empezar</p>';
    }
};
// ============================================================
// COMPATIBILIDAD: Alias VV_VOCES → VV_VOCES_V2 + métodos faltantes
// ============================================================
window.VV_VOCES = window.VV_VOCES_V2;

// Wrapper: cuando se selecciona un archivo de audio
VV_VOCES_V2.onAudioSelected = function() {
    const fileAudio = document.getElementById('vv-upload-audio');
    const btnCargar = document.getElementById('vv-btn-cargar-estudio');
    const nameDisplay = document.getElementById('vv-audio-name');
    if (fileAudio && fileAudio.files.length > 0) {
        if (btnCargar) {
            btnCargar.disabled = false;
            btnCargar.style.background = "#34c759";
        }
        if (nameDisplay) nameDisplay.textContent = '🎵 ' + fileAudio.files[0].name;
    }
};

// Wrapper: cuando se selecciona un archivo de letra
VV_VOCES_V2.onLyricSelected = function() {
    const fileLetra = document.getElementById('vv-upload-letra');
    const nameDisplay = document.getElementById('vv-letra-name');
    if (fileLetra && fileLetra.files.length > 0 && nameDisplay) {
        nameDisplay.textContent = '📄 ' + fileLetra.files[0].name;
    }
};
VV_VOCES_V2.ajustarVolumen = function(tipo, valor) {
    if (!this.audioContext) return;
    const vol = parseFloat(valor);
    if (tipo === 'voz' && this.micGain) {
        this.micGain.gain.value = vol;
    } else if (tipo === 'musica' && this.musicGain) {
        this.musicGain.gain.value = vol;
    }
};

// Wrapper: cargar pista desde los inputs del HTML
VV_VOCES_V2.loadLocalTrackFromInputs = function() {
    const fileAudio = document.getElementById('vv-upload-audio');
    const fileLetra = document.getElementById('vv-upload-letra');
    const audioFile = fileAudio && fileAudio.files[0] ? fileAudio.files[0] : null;
    const lrcFile = fileLetra && fileLetra.files[0] ? fileLetra.files[0] : null;
    this.loadLocalTrack(audioFile, lrcFile);
};

// Wrapper: toggle grabación
VV_VOCES_V2.toggleRecording = function() {
    if (!this.mediaRecorder || this.mediaRecorder.state === "inactive") {
        this.startRecording();
    } else {
        this.stopRecording();
    }
};

// Wrapper: publicar (lee del DOM como espera el HTML)
VV_VOCES_V2.publishOriginal = function() {
    const titulo = document.getElementById('vv-input-titulo-obra').value.trim();
    const checkbox = document.getElementById('vv-check-derechos').checked;
    
    if (!titulo) {
        alert("Por favor, ingresá el título de tu obra.");
        return;
    }
    if (!checkbox) {
        alert("Debés confirmar que poseés los derechos de autor de la obra para publicarla.");
        return;
    }
    if (!this.videoGrabadoBlob) {
        alert("No hay grabación para publicar.");
        return;
    }

    const perms = window.VV_ROLES ? VV_ROLES.getPermissions() : {};
    if (!perms.canFullKaraoke) {
        alert("Necesitás ser vecino verificado para publicar obras.");
        return;
    }

    if (window.VV_VOCES && VV_VOCES.uploadVideo) {
        VV_VOCES.uploadVideo(this.videoGrabadoBlob, {
            title: titulo,
            is_original: true,
            author_name: perms.displayRole || 'Artista',
            track_id: null
        }).then(() => {
            alert('🎉 ¡Tu obra fue publicada en Voces Virtuales!');
            this.discardRecording();
        }).catch(err => {
            console.error('Error publicando:', err);
            alert('Error al publicar: ' + err.message);
        });
    } else {
        alert('Sistema de subida no disponible');
    }
};

// Descargar grabación localmente
VV_VOCES_V2.descargarLocal = function() {
    if (!this.videoGrabadoBlob) {
        alert("No hay grabación para descargar.");
        return;
    }
    const url = URL.createObjectURL(this.videoGrabadoBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mi-grabacion-' + Date.now() + '.webm';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};

// Grabar sin pista (modo acústico)
VV_VOCES_V2.irAGrabarSinPista = function() {
    // Limpiar AudioContext anterior
    if (this.audioContext) {
        try { this.audioContext.close(); } catch(e) {}
        this.audioContext = null;
    }
    this.musicSource = null;
    this.micGain = null;
    this.musicGain = null;

    this.audioTrackBlobURL = null;
    this.isLRC = false;
    const container = document.getElementById('vv-letra-container');
    if (container) container.innerHTML = "🎵 Modo Acústico — Tocá grabar y empezá a tocar tu instrumento";

    // Reemplazar audio element
    const oldAudio = document.getElementById('vv-pista-audio');
    if (oldAudio) {
        const newAudio = document.createElement('audio');
        newAudio.id = 'vv-pista-audio';
        newAudio.controls = true;
        oldAudio.parentNode.replaceChild(newAudio, oldAudio);
    }

    document.getElementById('vv-zona-subida').classList.add('oculto');
    document.getElementById('vv-zona-grabacion').classList.remove('oculto');
};


// Stubs para explorar (si no existen aún)
VV_VOCES_V2.switchTab = function(tab) {
    if (tab === 'ensayo') {
        const tabCrear = document.getElementById('vv-tab-crear');
        const tabEnsayo = document.getElementById('vv-tab-ensayo');
        if (tabCrear) tabCrear.classList.add('oculto');
        if (tabEnsayo) tabEnsayo.classList.remove('oculto');
        this.currentMode = 'ensayo';
    } else if (tab === 'crear') {
        const tabEnsayo = document.getElementById('vv-tab-ensayo');
        const tabCrear = document.getElementById('vv-tab-crear');
        if (tabEnsayo) tabEnsayo.classList.add('oculto');
        if (tabCrear) tabCrear.classList.remove('oculto');
        this.currentMode = 'crear';
    } else if (tab === 'explorar') {
        // Si existe un tab explorar, mostrarlo; si no, alert
        const tabExplorar = document.getElementById('vv-tab-explorar');
        if (tabExplorar) {
            document.getElementById('vv-tab-crear').classList.add('oculto');
            tabExplorar.classList.remove('oculto');
        } else {
            console.log('Tab explorar no disponible aún');
        }
    }
};

VV_VOCES_V2.cargarFeed = function() {
    console.log('Cargar feed - no implementado aún');
};
// ============================================================
// SUBIDA DE VIDEOS A SUPABASE
// ============================================================
VV_VOCES_V2.MAX_VIDEO_MB = 40;
VV_VOCES_V2.MAX_VIDEO_SEG = 300;   // 5 minutos

VV_VOCES_V2.validarVideo = async function (blob) {
    const mb = blob.size / 1048576;
    if (mb > this.MAX_VIDEO_MB) {
        throw new Error(`El video pesa ${mb.toFixed(1)} MB. El máximo es ${this.MAX_VIDEO_MB} MB.`);
    }

    const duracion = await new Promise((resolve, reject) => {
        const v = document.createElement('video');
        v.preload = 'metadata';
        v.onloadedmetadata = () => {
            const d = v.duration;
            URL.revokeObjectURL(v.src);
            resolve(d);
        };
        v.onerror = () => reject(new Error('No se pudo leer el video'));
        v.src = URL.createObjectURL(blob);
    });

    if (duracion > this.MAX_VIDEO_SEG) {
        throw new Error(`El video dura ${Math.round(duracion)}s. El máximo es ${this.MAX_VIDEO_SEG}s.`);
    }
    return duracion;
};

VV_VOCES_V2.generarMiniatura = async function (blob, ancho = 320) {
    const url = URL.createObjectURL(blob);
    const v = document.createElement('video');
    v.src = url;
    v.muted = true;
    v.playsInline = true;

    await new Promise((resolve, reject) => {
        v.onloadeddata = resolve;
        v.onerror = () => reject(new Error('No se pudo generar la miniatura'));
    });

    v.currentTime = Math.min(2, (v.duration || 2) / 2);
    await new Promise((resolve) => { v.onseeked = resolve; });

    const canvas = document.createElement('canvas');
    canvas.width = ancho;
    canvas.height = Math.round(ancho * (v.videoHeight || 9) / (v.videoWidth || 16));
    canvas.getContext('2d').drawImage(v, 0, 0, canvas.width, canvas.height);

    const thumbBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
    URL.revokeObjectURL(url);
    return thumbBlob;
};

VV_VOCES_V2.uploadVideo = async function(videoBlob, metadata) {
    const user = VV_ROLES.getCurrentUser();
    if (!user) {
        throw new Error('Debés iniciar sesión para subir videos');
    }

    // 0. Validar tamaño y duración ANTES de subir nada
    await this.validarVideo(videoBlob);

    const ext = videoBlob.type.includes('mp4') ? 'mp4' : 'webm';
    const baseName = `${user.id}_${Date.now()}`;
    const fileName = `voces-virtuales/${baseName}.${ext}`;

    // 1. Subir el video
    const { error: uploadError } = await supabase.storage
        .from('barrio-media')
        .upload(fileName, videoBlob, {
            contentType: videoBlob.type,
            cacheControl: '31536000'
        });

    if (uploadError) {
        console.error('Error subiendo a Storage:', uploadError);
        throw new Error('No se pudo subir el video: ' + uploadError.message);
    }

    const { data: urlData } = supabase.storage
        .from('barrio-media')
        .getPublicUrl(fileName);

    const videoUrl = urlData.publicUrl;

    // 2. Generar y subir la miniatura
    let thumbnailUrl = null;
    let thumbPath = null;

    try {
        const thumbBlob = await this.generarMiniatura(videoBlob);
        thumbPath = `voces-virtuales/thumbs/${baseName}.jpg`;

        const { error: thErr } = await supabase.storage
            .from('barrio-media')
            .upload(thumbPath, thumbBlob, {
                contentType: 'image/jpeg',
                cacheControl: '31536000'
            });

        if (thErr) throw thErr;

        thumbnailUrl = supabase.storage
            .from('barrio-media')
            .getPublicUrl(thumbPath).data.publicUrl;

    } catch (e) {
        console.warn('No se pudo generar la miniatura:', e);
        thumbPath = null;
    }

    // 3. Insertar el registro en la tabla
    const registro = {
        user_id: user.id,
        user_name: user.name || user.email || 'Anónimo',
        title: metadata.title || 'Sin título',
        video_url: videoUrl,
        thumbnail_url: thumbnailUrl,
        audio_url: this.audioTrackBlobURL || null,
        track_id: metadata.track_id || '',
        track_title: metadata.track_title || null,
        is_original: metadata.is_original || false,
        is_acoustic: !this.audioTrackBlobURL,
        is_duet: false,
        parent_video_id: null,
        visible: true,
        estado_moderacion: 'aprobado',
        reportado: false,
        likes_count: 0,
        views_count: 0,
        neighborhood: VV.data.neighborhood || user.neighborhood
    };

    const { data: insertData, error: insertError } = await supabase
        .from('karaoke_videos')
        .insert([registro])
        .select()
        .single();

    if (insertError) {
        console.error('Error insertando en tabla:', insertError);

        // LIMPIEZA: si falla el registro, borrar los archivos subidos.
        // Esto es lo que evitaba los 12 huérfanos.
        const aBorrar = [fileName, thumbPath].filter(Boolean);
        await supabase.storage.from('barrio-media').remove(aBorrar);

        throw new Error('No se pudo registrar el video: ' + insertError.message);
    }

    console.log('✅ Video subido:', videoUrl);

    if (window.VV_WALLET) {
        VV_WALLET.rewardVideoUpload(user.id);
    }

    return { success: true, url: videoUrl, data: insertData };
};

// ============================================================
// TAB 3: EXPLORAR — Feed público de videos
// ============================================================
VV_VOCES_V2.cargarFeed = async function() {
    const container = document.getElementById('vv-feed-container');
    if (!container) return;

    container.innerHTML = '<p style="text-align:center;color:#94a3b8;padding:2rem;">Cargando obras del barrio...</p>';

    try {
         const { data, error } = await supabase
            .from('karaoke_videos')
            .select('*')
            .eq('visible', true)
            .eq('estado_moderacion', 'aprobado')
            .eq('neighborhood', VV.data.neighborhood)
            .order('created_at', { ascending: false })
            .limit(24);

        if (error) throw error;

        if (!data || data.length === 0) {
            container.innerHTML = `
                <div style="text-align:center;padding:3rem;color:#94a3b8;">
                    <i class="fas fa-microphone-slash" style="font-size:3rem;margin-bottom:1rem;"></i>
                    <p>Todavía no hay obras publicadas.</p>
                    <p style="font-size:0.85rem;">¡Sé el primero en compartir tu voz!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = data.map(video => this.renderVideoCard(video)).join('');

    } catch (err) {
        console.error('Error cargando feed:', err);
        container.innerHTML = '<p style="text-align:center;color:#ef4444;padding:2rem;">Error al cargar. Intentá de nuevo.</p>';
    }
};

VV_VOCES_V2.renderVideoCard = function(video) {
    const fecha = new Date(video.created_at).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
    const tipo = video.is_original ? '✨ Original' : '🎵 Cover';
    const acustico = video.is_acoustic ? '🎸 Acústico' : '';

    const miniatura = video.thumbnail_url
        ? `<img src="${video.thumbnail_url}" alt="" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:cover;">`
        : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#4c1d95,#8b5cf6);font-size:2rem;">🎤</div>`;

    return `
        <div class="vv-video-card" onclick="VV_VOCES_V2.openVideoPlayer('${video.id}')">
            <div class="vv-video-thumb">
                ${miniatura}
                <div class="vv-play-overlay"><i class="fas fa-play"></i></div>
            </div>
            <div class="vv-video-info">
                <h4>${VV.utils.escapeHtml(video.title || 'Sin título')}</h4>
                <p class="vv-video-author">${VV.utils.escapeHtml(video.user_name || 'Anónimo')}</p>
                <div class="vv-video-meta">
                    <span>${tipo} ${acustico}</span>
                    <span>👍 ${video.likes_count || 0}</span>
                    <span>💬 ${video.comments_count || 0}</span>
                    <span>🎁 ${video.gifts_count || 0}</span>
                    <span>👁 ${video.views_count || 0}</span>
                    <span>${fecha}</span>
                </div>
                <button onclick="event.stopPropagation(); denunciarPublicacion('${video.id}', 'voces')" style="background:transparent;border:none;color:#94a3b8;cursor:pointer;font-size:0.7rem;margin-top:0.5rem;">🚩 Denunciar</button>
            </div>
        </div>
    `;
};




VV_VOCES_V2.openVideoPlayer = async function(videoId) {
    const existingModal = document.getElementById('vv-video-modal');
    if (existingModal) existingModal.remove();

    let video = null;

    try {
        const { data, error } = await supabase
            .from('karaoke_videos')
            .select('*')
            .eq('id', videoId)
            .single();

        if (error) throw error;
        video = data;

        await supabase
            .from('karaoke_videos')
            .update({ views_count: (video.views_count || 0) + 1 })
            .eq('id', videoId);

    } catch (err) {
        console.error('Error abriendo video:', err);
        alert('No se pudo cargar el video');
        return;
    }

    const user = VV_ROLES.getCurrentUser();
    const canInteract = user && VV_ROLES.getPermissions().canFullKaraoke;

    const modal = document.createElement('div');
    modal.id = 'vv-video-modal';
    modal.className = 'modal-overlay active';
    modal.style.zIndex = '9999';
    modal.innerHTML = `
        <div class="modal-form" style="max-width:600px;padding:0;">
            <button class="vv-modal-close" onclick="VV_VOCES_V2.closeVideoPlayer()" style="position:absolute;top:0.5rem;right:0.5rem;background:rgba(0,0,0,0.5);border:none;color:#fff;width:32px;height:32px;border-radius:50%;cursor:pointer;font-size:1rem;z-index:1;">✕</button>
            <video controls autoplay style="width:100%;border-radius:12px 12px 0 0;background:#000;">
                <source src="${video.video_url}" type="${this.getVideoType(video.video_url)}">
            </video>
            <div style="padding:1rem;">
                <h3 style="margin:0 0 0.25rem;color:#1e293b;">${video.title}</h3>
                <p style="margin:0 0 0.5rem;color:#64748b;font-size:0.85rem;">${video.user_name || 'Anónimo'}</p>
                <div style="display:flex;gap:1rem;font-size:0.85rem;color:#64748b;margin-bottom:1rem;">
                    <span id="vv-likes-count">👍 ${video.likes_count || 0}</span>
                    <span>👁 ${(video.views_count || 0) + 1}</span>
                    <span>${video.is_original ? '✨ Original' : '🎵 Cover'}</span>
                </div>
                <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
                    ${canInteract ? `
                        <button class="vv-btn-like" onclick="VV_VOCES_V2.toggleLike('${video.id}')" style="background:#f1f5f9;border:1px solid #e2e8f0;color:#1e293b;padding:0.5rem 1rem;border-radius:8px;cursor:pointer;font-size:0.85rem;">
                            👍 Me gusta
                        </button>
                        <button class="vv-btn-comment" onclick="VV_VOCES_V2.showComments('${video.id}')" style="background:#f1f5f9;border:1px solid #e2e8f0;color:#1e293b;padding:0.5rem 1rem;border-radius:8px;cursor:pointer;font-size:0.85rem;">
                            💬 Comentar
                        </button>
                        <button class="vv-btn-gift" onclick="VV_VOCES_V2.showGiftPicker('${video.id}', '${video.user_id}')" style="background:rgba(251,191,36,0.15);border:1px solid rgba(251,191,36,0.3);color:#f59e0b;padding:0.5rem 1rem;border-radius:8px;cursor:pointer;font-size:0.85rem;">
                            🎁 Regalar
                        </button>
                        <button class="vv-btn-denunciar" onclick="denunciarPublicacion('${video.id}', 'voces')" style="background:transparent;border:1px solid #e2e8f0;color:#94a3b8;padding:0.5rem 1rem;border-radius:8px;cursor:pointer;font-size:0.85rem;">
                            🚩 Denunciar
                        </button>
                    ` : '<p style="color:#94a3b8;font-size:0.85rem;">Iniciá sesión para interactuar</p>'}
                </div>
                ${VV.utils.canModerate() ? `
                    <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-top:0.75rem;padding-top:0.75rem;border-top:1px solid #e2e8f0;">
                        <span style="font-size:0.75rem;color:#94a3b8;width:100%;margin-bottom:0.25rem;">🛡️ Panel de moderación:</span>
                        <button onclick="VV.moderator.toggleVideoVisibility('${video.id}', ${!video.visible})" style="background:#f59e0b;color:white;border:none;padding:0.5rem 1rem;border-radius:8px;cursor:pointer;font-size:0.8rem;flex:1;min-width:100px;">
                            <i class="fas fa-${video.visible ? 'pause' : 'play'}"></i> ${video.visible ? 'Pausar' : 'Activar'}
                        </button>
                        <button onclick="VV.moderator.deleteVideo('${video.id}', '${(video.title || '').replace(/'/g, "\\'")}')" style="background:#ef4444;color:white;border:none;padding:0.5rem 1rem;border-radius:8px;cursor:pointer;font-size:0.8rem;flex:1;min-width:100px;">
                            <i class="fas fa-trash"></i> Eliminar
                        </button>
                    </div>
                ` : ''}

                <div id="vv-comments-section" style="display:none;margin-top:1rem;"></div>
                <div id="vv-gifts-section" style="margin-top:1rem;"></div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    this.loadVideoGifts(videoId);
    // Cargar comentarios automáticamente al abrir el reproductor
    const commentsSection = document.getElementById('vv-comments-section');
    if (commentsSection) commentsSection.style.display = 'none';
    this.showComments(videoId, true);

    modal.onclick = function(e) {
        if (e.target === modal) VV_VOCES_V2.closeVideoPlayer();
    };
};

VV_VOCES_V2.closeVideoPlayer = function() {
    const modal = document.getElementById('vv-video-modal');
    if (modal) {
        const video = modal.querySelector('video');
        if (video) video.pause();
        modal.remove();
    }
};

VV_VOCES_V2.toggleLike = async function(videoId) {
    const user = VV_ROLES.getCurrentUser();
    if (!user) {
        alert('Iniciá sesión para dar like');
        return;
    }

    try {
        const { data: existing } = await supabase
            .from('karaoke_likes')
            .select('id')
            .eq('video_id', videoId)
            .eq('user_id', user.id)
            .maybeSingle();

        if (existing) {
            await supabase.from('karaoke_likes').delete().eq('id', existing.id);
            const { data: video } = await supabase.from('karaoke_videos').select('likes_count').eq('id', videoId).single();
            await supabase.from('karaoke_videos').update({ likes_count: Math.max(0, (video.likes_count || 0) - 1) }).eq('id', videoId);
            const btn = document.querySelector('.vv-btn-like');
            if (btn) btn.style.background = '';
        } else {
            await supabase.from('karaoke_likes').insert([{ video_id: videoId, user_id: user.id }]);
            const { data: video } = await supabase.from('karaoke_videos').select('likes_count, user_id').eq('id', videoId).single();
            await supabase.from('karaoke_videos').update({ likes_count: (video.likes_count || 0) + 1 }).eq('id', videoId);
            const btn = document.querySelector('.vv-btn-like');
            if (btn) btn.style.background = 'rgba(52, 199, 89, 0.3)';
            // Recompensa al dueño del video
            if (window.VV_WALLET && video.user_id) {
                VV_WALLET.rewardReceiveLike(video.user_id, videoId);
            }
        }

        // Actualizar el contador del botón sin recargar el feed
        const { data: updated } = await supabase.from('karaoke_videos').select('likes_count').eq('id', videoId).single();
        const btn = document.querySelector('.vv-btn-like');
        if (btn) {
            btn.innerHTML = `👍 ${updated.likes_count || 0}`;
        }

        // Actualizar también el contador en las estadísticas
        const countSpan = document.getElementById('vv-likes-count');
        if (countSpan) {
            countSpan.textContent = `👍 ${updated.likes_count || 0}`;
        }
    } catch (err) {
        console.error('Error en like:', err);
    }
};

VV_VOCES_V2.COMENTARIOS = {
    musical: ['¡Qué linda melodía!', 'La letra me llegó al corazón', 'Gran interpretación', 'Se nota el talento'],
    energia: ['¡A full!', 'Me hiciste bailar', 'Pura energía positiva', 'Esto levanta el ánimo'],
    emocional: ['Me emocionaste', 'Se siente de verdad', 'Tiene alma', 'Directo al corazón'],
    reconocimiento: ['Felicitaciones vecino!', 'El barrio te aplaude', 'Seguí así', 'Orgullo del barrio'],
    especial: ['Candidato al certamen', 'Esto merece un regalo', 'No paro de escucharlo', 'Lo compartí con todos']
};

VV_VOCES_V2.showComments = async function(videoId, forceReload) {
    const section = document.getElementById('vv-comments-section');
    if (!section) return;

    // Si está visible y no es recarga forzada, ocultar (toggle)
    if (section.style.display === 'block' && !forceReload) {
        section.style.display = 'none';
        return;
    }

    // Mostrar y cargar comentarios
    section.style.display = 'block';
    section.innerHTML = '<p style="color:#94a3b8;">Cargando comentarios...</p>';

    try {
        const { data: comments } = await supabase
            .from('karaoke_comments')
            .select('*')
            .eq('video_id', videoId)
            .order('created_at', { ascending: false });

        const user = VV_ROLES.getCurrentUser();

        let html = '<div class="vv-comments-list">';

        if (comments && comments.length > 0) {
            html += comments.map(c => `
                <div class="vv-comment-badge">
                    <span class="vv-comment-cat">${this.categoryEmoji(c.category)}</span>
                    <span>${c.comment_text}</span>
                </div>
            `).join('');
        } else {
            html += '<p style="color:#94a3b8;font-size:0.85rem;">Sin comentarios aún</p>';
        }

        html += '</div>';

        if (user) {
            html += '<div class="vv-comment-picker">';
            html += '<p style="font-size:0.8rem;color:#94a3b8;margin-bottom:0.5rem;">Elegí un comentario:</p>';

            for (const [cat, textos] of Object.entries(this.COMENTARIOS)) {
                html += `<div class="vv-comment-category">`;
                html += `<span class="vv-comment-cat-label">${this.categoryEmoji(cat)} ${cat}</span>`;
                textos.forEach((texto, i) => {
                    html += `<button class="vv-comment-btn" onclick="VV_VOCES_V2.postComment('${videoId}', '${cat}', '${texto.replace(/'/g, "\\'")}')">${texto}</button>`;
                });
                html += `</div>`;
            }
            html += '</div>';
        }

        section.innerHTML = html;

    } catch (err) {
        console.error('Error cargando comentarios:', err);
        section.innerHTML = '<p style="color:#ef4444;font-size:0.85rem;">Error al cargar comentarios</p>';
    }
};


VV_VOCES_V2.categoryEmoji = function(category) {
    const emojis = { musical: '🎵', energia: '🔥', emocional: '❤️', reconocimiento: '👏', especial: '🌟' };
    return emojis[category] || '💬';
};

VV_VOCES_V2.postComment = async function(videoId, category, text) {
    const user = VV_ROLES.getCurrentUser();
    if (!user) {
        alert('Iniciá sesión para comentar');
        return;
    }

    try {
        const { data: existing } = await supabase
            .from('karaoke_comments')
            .select('id')
            .eq('video_id', videoId)
            .eq('user_id', user.id)
            .single();

        if (existing) {
            await supabase
                .from('karaoke_comments')
                .update({ comment_text: text, category: category })
                .eq('id', existing.id);
        } else {
            await supabase
                .from('karaoke_comments')
                .insert([{
                    video_id: videoId,
                    user_id: user.id,
                    user_name: user.name || user.email || 'Anónimo',
                    emoji: VV_VOCES_V2.categoryEmoji(category),
                    video_timestamp: 0,
                    comment_text: text,
                    category: category
                }]);

        }

        this.showComments(videoId, true);


    } catch (err) {
        console.error('Error posteando comentario:', err);
        alert('No se pudo enviar el comentario');
    }
};
// ============================================================
// SISTEMA DE REGALOS EN VIDEOS
// ============================================================
VV_VOCES_V2.showGiftPicker = async function(videoId, toUserId) {
    const user = VV_ROLES.getCurrentUser();
    if (!user) {
        alert('Iniciá sesión para regalar');
        return;
    }

    if (user.id === toUserId) {
        alert('No podés regalarte a vos mismo 😄');
        return;
    }

    if (!window.VV_WALLET) {
        alert('Sistema de billetera no disponible');
        return;
    }

    const { balance } = await VV_WALLET.getBalance(user.id);
    const items = await VV_WALLET.getShopItems('regalo');

    const modal = document.createElement('div');
    modal.id = 'vv-gift-modal';
    modal.className = 'vv-modal-overlay';
    modal.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;z-index:10000;';
    modal.innerHTML = `
        <div class="vv-modal-content" style="max-width:400px;">
            <button class="vv-modal-close" onclick="document.getElementById('vv-gift-modal').remove()">✕</button>
            <div style="padding:1.25rem;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
                    <h3 style="margin:0;color:#f1f5f9;">🎁 Enviar Regalo</h3>
                    <div style="display:flex;align-items:center;gap:0.4rem;background:rgba(251,191,36,0.15);padding:0.4rem 0.8rem;border-radius:20px;">
                        <span>🪙</span>
                        <span style="font-weight:700;color:#fbbf24;">${balance}</span>
                    </div>
                </div>
                <p style="color:#94a3b8;font-size:0.8rem;margin-bottom:0.75rem;">Elegí un regalo para enviar:</p>
                <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.5rem;">
                    ${items.map(item => `
                        <div onclick="VV_VOCES_V2.sendGiftToVideo('${videoId}', '${toUserId}', '${item.code}', '${item.nombre}', ${item.precio_monedas})" 
                             style="background:rgba(255,255,255,0.05);border-radius:10px;padding:0.75rem;text-align:center;cursor:pointer;border:1px solid rgba(255,255,255,0.08);transition:all 0.2s;"
                             onmouseover="this.style.background='rgba(251,191,36,0.1)';this.style.borderColor='rgba(251,191,36,0.3)'"
                             onmouseout="this.style.background='rgba(255,255,255,0.05)';this.style.borderColor='rgba(255,255,255,0.08)'">
                            <div style="font-size:2rem;margin-bottom:0.25rem;">${item.icono}</div>
                            <p style="margin:0;font-size:0.7rem;color:#cbd5e1;">${item.nombre}</p>
                            <p style="margin:0.2rem 0 0;font-size:0.8rem;color:#fbbf24;font-weight:700;">🪙 ${item.precio_monedas}</p>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
};

VV_VOCES_V2.sendGiftToVideo = async function(videoId, toUserId, itemCode, itemName, price) {
    const result = await VV_WALLET.sendGift(toUserId, itemCode, videoId, 'video');
    
    if (result.success) {
        document.getElementById('vv-gift-modal').remove();
        alert(`🎉 ¡${itemName} enviado!`);
        // Actualizar saldo visible
        if (document.getElementById('wallet-balance-display')) {
            VV_WALLET.renderBalanceWidget('wallet-balance-display');
        }
    } else {
        alert('❌ ' + result.error);
    }
};
VV_VOCES_V2.loadVideoGifts = async function(videoId) {
    const section = document.getElementById('vv-gifts-section');
    if (!section) return;

    try {
        const { data: gifts, error } = await supabase
            .from('regalos_enviados')
            .select('*')
            .eq('publicacion_id', videoId)
            .order('created_at', { ascending: false });

        if (error) throw error;

        if (!gifts || gifts.length === 0) {
            section.innerHTML = '<p style="color:#94a3b8;font-size:0.8rem;">🎁 Sin regalos aún</p>';
            return;
        }

        // Obtener info del catálogo
        const codes = [...new Set(gifts.map(g => g.tipo_regalo))];
        const { data: items } = await supabase
            .from('catalogo_regalos')
            .select('*')
            .in('code', codes);

        // Obtener nombres de emisores
        const senderIds = [...new Set(gifts.map(g => g.emisor_id))];
        const { data: users } = await supabase
            .from('users')
            .select('id, name')
            .in('id', senderIds);

        const itemMap = {};
        items.forEach(i => itemMap[i.code] = i);
        const userMap = {};
        users.forEach(u => userMap[u.id] = u.name || 'Anónimo');

        let html = '<div style="margin-top:0.5rem;">';
        html += '<p style="font-size:0.8rem;color:#94a3b8;margin-bottom:0.5rem;">🎁 Regalos recibidos:</p>';
        html += '<div style="display:flex;flex-wrap:wrap;gap:0.4rem;">';

        gifts.forEach(g => {
            const item = itemMap[g.tipo_regalo] || {};
            const senderName = userMap[g.emisor_id] || 'Anónimo';
            html += `
                <div style="background:rgba(251,191,36,0.1);border:1px solid rgba(251,191,36,0.2);border-radius:20px;padding:0.3rem 0.7rem;display:flex;align-items:center;gap:0.3rem;font-size:0.75rem;" title="De: ${senderName}">
                    <span style="font-size:1.1rem;">${item.icono || '🎁'}</span>
                    <span style="color:#fbbf24;font-weight:600;">${item.nombre || g.tipo_regalo}</span>
                    <span style="color:#94a3b8;">· ${senderName}</span>
                </div>
            `;
        });

        html += '</div></div>';
        section.innerHTML = html;

    } catch (err) {
        console.error('Error cargando regalos del video:', err);
        section.innerHTML = '';
    }
};


// Inicializar al cargar
// ============================================================
// WIDGET DASHBOARD — Preview de 3 videos
// ============================================================
VV_VOCES_V2.cargarWidgetDashboard = async function() {
    const container = document.getElementById('widget-vv-feed');
    if (!container) return;

    try {
        const { data, error } = await supabase
            .from('karaoke_videos')
            .select('*')
            .eq('visible', true)
            .eq('estado_moderacion', 'aprobado')
            .order('created_at', { ascending: false })
            .limit(3);

        if (error) throw error;

        if (!data || data.length === 0) {
            container.innerHTML = `
                <div style="text-align:center;color:#94a3b8;grid-column:1/-1;padding:0.5rem;">
                    <p style="margin:0;font-size:0.85rem;">🎤 Sin obras aún</p>
                    <p style="margin:0;font-size:0.75rem;">¡Sé el primero en compartir tu voz!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = data.map(video => `
            <div class="widget-vv-card" onclick="conmutarVistasPro('#voces'); VV_VOCES_V2.switchTab('explorar'); VV_VOCES_V2.cargarFeed(); setTimeout(() => VV_VOCES_V2.openVideoPlayer('${video.id}'), 300);" 
                 style="background: rgba(255,255,255,0.05); border-radius: 12px; overflow: hidden; cursor: pointer; transition: transform 0.2s, box-shadow 0.2s; border: 1px solid rgba(255,255,255,0.08);"
                 onmouseover="this.style.transform='translateY(-4px)';this.style.boxShadow='0 8px 24px rgba(0,0,0,0.3)'"
                 onmouseout="this.style.transform='';this.style.boxShadow=''">
                 <div style="position:relative;aspect-ratio:16/9;background:#000;overflow:hidden;">
                    ${video.thumbnail_url
                        ? `<img src="${video.thumbnail_url}" alt="" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:cover;">`
                        : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#4c1d95,#8b5cf6);font-size:1.5rem;">🎤</div>`}
                    <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:36px;height:36px;background:rgba(0,0,0,0.6);border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:0.9rem;">
                        <i class="fas fa-play"></i>
                    </div>
                </div>
                <div style="padding:0.6rem;">
                    <p style="margin:0;font-size:0.85rem;color:#f1f5f9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${video.title || 'Sin título'}</p>
                    <p style="margin:0.15rem 0 0;font-size:0.75rem;color:#94a3b8;">${video.user_name || 'Anónimo'} · 👍 ${video.likes_count || 0}</p>
                </div>
            </div>
        `).join('');

    } catch (err) {
        console.error('Error cargando widget:', err);
        if (container) container.innerHTML = '<p style="text-align:center;color:#94a3b8;grid-column:1/-1;font-size:0.85rem;">Error al cargar</p>';
    }
};

window.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('modulo-voces-virtuales')) {
        VV_VOCES_V2.init();
    }
    if (document.getElementById('widget-vv-feed')) {
        VV_VOCES_V2.cargarWidgetDashboard();
    }
    // Inicializar billetera
    if (document.getElementById('wallet-balance-display') && window.VV_WALLET) {
        const user = VV_ROLES.getCurrentUser();
        if (user) {
            VV_WALLET.renderBalanceWidget('wallet-balance-display');
            VV_WALLET.rewardDailyLogin(user.id);
        } else {
            document.getElementById('wallet-balance-display').innerHTML = '<span style="color:#94a3b8;font-size:0.8rem;">Iniciá sesión</span>';
        }
    }
});

// ========== FILTROS DE CÁMARA ==========

VV_VOCES_V2.setFilter = function(filter, btn) {
    this.currentFilter = filter === 'none' ? '' : filter;
    const preview = document.getElementById('vv-camara-preview');
    if (preview) preview.style.filter = filter === 'none' ? '' : filter;
    document.querySelectorAll('.vv-filter-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
};

// ========== EDICIÓN POST-GRABACIÓN ==========
VV_VOCES_V2.formatTime = function(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return m + ':' + s.toString().padStart(2, '0');
};

VV_VOCES_V2.initTrimControls = function() {
    const video = document.getElementById('vv-preview-grabacion');
    const startSlider = document.getElementById('vv-trim-start');
    const endSlider = document.getElementById('vv-trim-end');
    if (!video || !startSlider || !endSlider) return;

    const setup = () => {
        const duration = Math.floor(video.duration) || 0;
        if (duration === 0) return;
        startSlider.max = duration;
        startSlider.value = 0;
        endSlider.max = duration;
        endSlider.value = duration;
        VV_VOCES_V2.updateTrimDisplay();
    };

    if (video.readyState >= 1) setup();
    else video.addEventListener('loadedmetadata', setup, { once: true });
};

VV_VOCES_V2.updateTrimDisplay = function() {
    const startSlider = document.getElementById('vv-trim-start');
    const endSlider = document.getElementById('vv-trim-end');
    if (!startSlider || !endSlider) return;

    if (parseInt(startSlider.value) >= parseInt(endSlider.value)) {
        startSlider.value = parseInt(endSlider.value) - 1;
    }

    const startTime = document.getElementById('vv-trim-start-time');
    const endTime = document.getElementById('vv-trim-end-time');
    if (startTime) startTime.textContent = this.formatTime(parseInt(startSlider.value));
    if (endTime) endTime.textContent = this.formatTime(parseInt(endSlider.value));
};

VV_VOCES_V2.applyTrim = async function() {
    const startSlider = document.getElementById('vv-trim-start');
    const endSlider = document.getElementById('vv-trim-end');
    if (!startSlider || !endSlider) return;

    const start = parseInt(startSlider.value);
    const end = parseInt(endSlider.value);
    if (end - start < 1) { alert('El recorte debe durar al menos 1 segundo.'); return; }

    const btn = document.getElementById('vv-btn-trim');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Procesando...';

    try {
        const video = document.createElement('video');
        video.src = URL.createObjectURL(this.videoGrabadoBlob);
        video.muted = true;
        await new Promise(r => video.addEventListener('loadedmetadata', r, { once: true }));

        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 480;
        const ctx = canvas.getContext('2d');
        const canvasStream = canvas.captureStream(24);

        const audioContext = new AudioContext();
        const source = audioContext.createMediaElementSource(video);
        const dest = audioContext.createMediaStreamDestination();
        source.connect(dest);

        const combinedStream = new MediaStream();
        canvasStream.getVideoTracks().forEach(t => combinedStream.addTrack(t));
        dest.stream.getAudioTracks().forEach(t => combinedStream.addTrack(t));

        let mimeType = 'video/webm;codecs=vp8,opus';
        if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = 'video/webm';

        const recorder = new MediaRecorder(combinedStream, { mimeType });
        const chunks = [];
        recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
        recorder.onstop = () => {
            VV_VOCES_V2.videoGrabadoBlob = new Blob(chunks, { type: mimeType });
            const preview = document.getElementById('vv-preview-grabacion');
            if (preview) preview.src = URL.createObjectURL(VV_VOCES_V2.videoGrabadoBlob);
            audioContext.close();
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-cut"></i> Aplicar Recorte';
            setTimeout(() => VV_VOCES_V2.initTrimControls(), 200);
            alert('✅ Recorte aplicado: ' + VV_VOCES_V2.formatTime(start) + ' - ' + VV_VOCES_V2.formatTime(end));
        };

        video.currentTime = start;
        await new Promise(r => video.addEventListener('seeked', r, { once: true }));
        recorder.start();
        video.play();

        const drawFrame = () => {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            if (video.currentTime < end && !video.ended) {
                requestAnimationFrame(drawFrame);
            } else {
                video.pause();
                recorder.stop();
            }
        };
        video.addEventListener('playing', drawFrame, { once: true });

    } catch (err) {
        console.error('Error trim:', err);
        alert('Error al recortar: ' + err.message);
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-cut"></i> Aplicar Recorte';
    }
};

VV_VOCES_V2.applyAudioBoost = async function() {
    const boostSlider = document.getElementById('vv-audio-boost');
    if (!boostSlider) return;
    const boost = parseFloat(boostSlider.value);
    if (boost === 1) { alert('El volumen ya está normal (1.0x). Subí el slider para aumentar.'); return; }

    const btn = document.getElementById('vv-btn-boost');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Procesando...';

    try {
        const video = document.createElement('video');
        video.src = URL.createObjectURL(this.videoGrabadoBlob);
        video.muted = false;
        await new Promise(r => video.addEventListener('loadedmetadata', r, { once: true }));

        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 480;
        const ctx = canvas.getContext('2d');
        const canvasStream = canvas.captureStream(24);

        const audioContext = new AudioContext();
        const source = audioContext.createMediaElementSource(video);
        const gainNode = audioContext.createGain();
        gainNode.gain.value = boost;
        const dest = audioContext.createMediaStreamDestination();
        source.connect(gainNode);
        gainNode.connect(dest);

        const combinedStream = new MediaStream();
        canvasStream.getVideoTracks().forEach(t => combinedStream.addTrack(t));
        dest.stream.getAudioTracks().forEach(t => combinedStream.addTrack(t));

        let mimeType = 'video/webm;codecs=vp8,opus';
        if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = 'video/webm';

        const recorder = new MediaRecorder(combinedStream, { mimeType });
        const chunks = [];
        recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
        recorder.onstop = () => {
            VV_VOCES_V2.videoGrabadoBlob = new Blob(chunks, { type: mimeType });
            const preview = document.getElementById('vv-preview-grabacion');
            if (preview) preview.src = URL.createObjectURL(VV_VOCES_V2.videoGrabadoBlob);
            audioContext.close();
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-volume-up"></i> Aplicar Volumen';
            setTimeout(() => VV_VOCES_V2.initTrimControls(), 200);
            alert('✅ Volumen aplicado: ' + boost.toFixed(1) + 'x');
        };

        video.currentTime = 0;
        recorder.start();
        video.play();

        const drawFrame = () => {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            if (!video.ended) {
                requestAnimationFrame(drawFrame);
            } else {
                recorder.stop();
            }
        };
        video.addEventListener('playing', drawFrame, { once: true });

    } catch (err) {
        console.error('Error boost:', err);
        alert('Error al ajustar volumen: ' + err.message);
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-volume-up"></i> Aplicar Volumen';
    }
};
// ============================================================
// SUBIR VIDEO EDITADO (SUNO, editor externo, etc.)
// ============================================================
VV_VOCES_V2.uploadEditedVideo = async function() {
    const fileInput = document.getElementById('vv-upload-edited-file');
    const titleInput = document.getElementById('vv-upload-edited-title');

    if (!fileInput || !fileInput.files.length) {
        alert('Seleccioná un archivo de video');
        return;
    }

    const file = fileInput.files[0];
    const title = titleInput?.value?.trim() || 'Obra sin título';

    // Validar tamaño (50MB máximo en Supabase free)
    if (file.size > 50 * 1024 * 1024) {
        alert('⚠️ El video es muy grande. Máximo 50MB.');
        return;
    }

    // Validar permisos
    const perms = window.VV_ROLES ? VV_ROLES.getPermissions() : {};
    if (!perms.canFullKaraoke) {
        alert("Necesitás ser vecino verificado para publicar obras.");
        return;
    }

    // Mostrar progreso
    const btn = document.getElementById('vv-btn-upload-edited');
    if (btn) {
        btn.disabled = true;
        btn.textContent = '⏳ Subiendo...';
    }

    try {
        this.audioTrackBlobURL = null; // No hay pista de acompañamiento
        await VV_VOCES.uploadVideo(file, {
            title: title,
            is_original: true,
            author_name: perms.displayRole || 'Artista',
            track_id: null
        });
        alert('🎉 ¡Tu video fue publicado en Voces Virtuales!');
        fileInput.value = '';
        if (titleInput) titleInput.value = '';
        if (btn) {
            btn.disabled = false;
            btn.textContent = '📤 Publicar';
        }
        this.cargarFeed();
    } catch (err) {
        console.error('Error subiendo video editado:', err);
        alert('Error al publicar: ' + err.message);
        if (btn) {
            btn.disabled = false;
            btn.textContent = '📤 Publicar';
        }
    }
};

VV_VOCES_V2.onEditedFileSelected = function() {
    const fileInput = document.getElementById('vv-upload-edited-file');
    const nameDisplay = document.getElementById('vv-edited-file-name');
    if (fileInput && fileInput.files.length > 0) {
        const file = fileInput.files[0];
        const sizeMB = (file.size / 1024 / 1024).toFixed(1);
        if (nameDisplay) nameDisplay.textContent = `🎬 ${file.name} (${sizeMB}MB)`;
    }
};
// ============================================================
// SUBIR VIDEO EDITADO + FIX DE TIPO DE VIDEO
// ============================================================

// Detectar tipo de video según la URL
VV_VOCES_V2.getVideoType = function(url) {
    if (!url) return 'video/webm';
    if (url.includes('.mp4')) return 'video/mp4';
    if (url.includes('.mov')) return 'video/quicktime';
    return 'video/webm';
};

VV_VOCES_V2.uploadEditedVideo = async function() {
    const fileInput = document.getElementById('vv-upload-edited-file');
    const titleInput = document.getElementById('vv-upload-edited-title');
    const checkDerechos = document.getElementById('vv-check-derechos-editado');

    if (!fileInput || !fileInput.files.length) {
        alert('Seleccioná un archivo de video');
        return;
    }

    if (!checkDerechos || !checkDerechos.checked) {
        alert('Debés confirmar que sos el autor de la obra');
        return;
    }

    const file = fileInput.files[0];
    const title = titleInput?.value?.trim() || 'Obra sin título';

    if (file.size > 50 * 1024 * 1024) {
        alert('⚠️ El video es muy grande. Máximo 50MB.');
        return;
    }

    const perms = window.VV_ROLES ? VV_ROLES.getPermissions() : {};
    if (!perms.canFullKaraoke) {
        alert("Necesitás ser vecino verificado para publicar obras.");
        return;
    }

    const btn = document.getElementById('vv-btn-upload-edited');
    if (btn) {
        btn.disabled = true;
        btn.textContent = '⏳ Subiendo...';
    }

    try {
        this.audioTrackBlobURL = null;
        await VV_VOCES.uploadVideo(file, {
            title: title,
            is_original: true,
            author_name: perms.displayRole || 'Artista',
            track_id: null
        });
        alert('🎉 ¡Tu video fue publicado en Voces Virtuales!');
        fileInput.value = '';
        if (titleInput) titleInput.value = '';
        if (checkDerechos) checkDerechos.checked = false;
        const nameDisplay = document.getElementById('vv-edited-file-name');
        if (nameDisplay) nameDisplay.textContent = '';
        if (btn) {
            btn.disabled = false;
            btn.textContent = '📤 Publicar en el Barrio';
        }
        this.cargarFeed();
    } catch (err) {
        console.error('Error subiendo video editado:', err);
        alert('Error al publicar: ' + err.message);
        if (btn) {
            btn.disabled = false;
            btn.textContent = '📤 Publicar en el Barrio';
        }
    }
};

VV_VOCES_V2.onEditedFileSelected = function() {
    const fileInput = document.getElementById('vv-upload-edited-file');
    const nameDisplay = document.getElementById('vv-edited-file-name');
    if (fileInput && fileInput.files.length > 0) {
        const file = fileInput.files[0];
        const sizeMB = (file.size / 1024 / 1024).toFixed(1);
        if (nameDisplay) nameDisplay.textContent = `🎬 ${file.name} (${sizeMB}MB)`;
    }
};




