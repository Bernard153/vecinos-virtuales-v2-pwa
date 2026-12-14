/* ============================================================
   Widgets del dashboard: Cultura, Mejoras, Servicios,
   Anunciantes, Folleto y Farmacias de turno.
   Se insertan solos después de #geo-status y rotan cada 8 s.
   ============================================================ */
(function () {
    'use strict';

    var INTERVALO = 8000;
    var INTERVALO_DASH = 10000;   // ← cambialo acá si querés otro tiempo
    var VISIBLES = 3;

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function pick(o, keys) {
        for (var i = 0; i < keys.length; i++) {
            var v = o[keys[i]];
            if (v !== null && v !== undefined && v !== '') return v;
        }
        return '';
    }

    function tarjeta(item) {
        var media = item.img
            ? '<img src="' + esc(item.img) + '" alt="" loading="lazy" decoding="async" style="width:100%;height:90px;object-fit:cover;">'
            : '<div style="width:100%;height:90px;display:flex;align-items:center;justify-content:center;background:' +
              (item.grad || 'linear-gradient(135deg,#312e81,#4c1d95)') + ';font-size:1.8rem;">' +
              (item.emoji || '📌') + '</div>';

        var accion = item.detalle
            ? "VV.dashboardWidgets.detalle('" + registrar(item) + "')"
            : (item.onclick || '');

        return '<div onclick="' + accion + '" style="cursor:pointer;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:10px;overflow:hidden;">' +
            media +
            '<div style="padding:0.5rem;">' +
                '<div style="font-size:0.8rem;font-weight:600;color:#f1f5f9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(item.titulo) + '</div>' +
                '<div style="font-size:0.7rem;color:#94a3b8;margin-top:0.15rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(item.sub || '') + '</div>' +
            '</div>' +
        '</div>';
    }


    function widgetHTML(cfg) {
        return '<div id="widget-' + cfg.id + '" class="dashboard-widget" style="margin:1rem 0;background:linear-gradient(135deg,rgba(30,41,59,0.95),rgba(15,23,42,0.9));border-radius:16px;padding:1rem;border:1px solid ' + cfg.borde + ';">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem;flex-wrap:wrap;gap:0.5rem;">' +
                '<h3 style="margin:0;display:flex;align-items:center;gap:0.5rem;color:#f1f5f9;font-size:1.1rem;">' +
                    '<i class="fas ' + cfg.icono + '" style="color:' + cfg.color + ';"></i> ' + esc(cfg.titulo) +
                '</h3>' +
                '<button class="btn-primary" onclick="' + cfg.verTodo + '" style="font-size:0.8rem;padding:0.4rem 0.8rem;white-space:nowrap;flex-shrink:0;">Ver todo →</button>' +
            '</div>' +
            '<div id="grid-' + cfg.id + '" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:0.75rem;">' +
                '<p style="text-align:center;color:#94a3b8;grid-column:1/-1;padding:1rem;font-size:0.85rem;">Cargando...</p>' +
            '</div>' +
        '</div>';
    }
        // Registro de items con ficha de detalle
    var _items = {};
    var _contador = 0;

    function registrar(item) {
        var id = 'i' + (++_contador);
        _items[id] = item;
        return id;
    }
    // ===== Anuncios entre los módulos del dashboard =====
    function tarjetaAnuncio(ad) {
        var sp = ad.sponsors || {};

        var div = document.createElement('div');
        div.style.cssText =
            'position:relative;border-radius:16px;overflow:hidden;cursor:pointer;' +
            'min-height:140px;background:#1e293b;border:1px solid rgba(245,158,11,0.3);';

        div.innerHTML =
            '<img src="' + esc(ad.image_url) + '" alt="" loading="lazy" decoding="async" ' +
                'style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;">' +
            '<span style="position:absolute;top:6px;left:6px;background:rgba(0,0,0,.6);color:#fff;' +
                'font-size:0.6rem;padding:2px 6px;border-radius:50px;letter-spacing:.5px;">PUBLICIDAD</span>';

        div.onclick = function () {
            if (sp.website) window.open(sp.website, '_blank');
            else if (window.VV && VV.banner && VV.banner.showAllSponsors) VV.banner.showAllSponsors();
        };

        return div;
    }

    // ===== Bloque de anuncio debajo de Grupos del barrio =====
    function bloqueAnuncio(ad, id) {
        var sp = ad.sponsors || {};

        var div = document.createElement('div');
        div.id = id;
        div.className = 'dashboard-widget';
        div.style.cssText =
            'margin:1rem 0;border-radius:16px;overflow:hidden;position:relative;cursor:pointer;' +
            'border:1px solid rgba(245,158,11,0.3);background:#1e293b;';

        div.innerHTML =
            '<img src="' + esc(ad.image_url) + '" alt="" loading="lazy" decoding="async" ' +
                'style="width:100%;max-height:160px;object-fit:cover;display:block;">' +
            '<span style="position:absolute;top:8px;left:8px;background:rgba(0,0,0,.6);color:#fff;' +
                'font-size:0.6rem;padding:2px 8px;border-radius:50px;letter-spacing:.5px;">PUBLICIDAD</span>';

        div.onclick = function () {
            if (sp.website) window.open(sp.website, '_blank');
            else if (window.VV && VV.banner && VV.banner.showAllSponsors) VV.banner.showAllSponsors();
        };

        return div;
    }

    async function inyectarAnuncioGrupos(intentos) {
        intentos = intentos || 0;

        var grupos = document.getElementById('widget-grupos');
        if (!grupos) {
            if (intentos < 25) {
                setTimeout(function () { inyectarAnuncioGrupos(intentos + 1); }, 400);
            }
            return false;
        }

        if (document.getElementById('ad-dash-grupos')) return true;

        var r = await supabase.from('sponsor_spaces')
            .select('*, sponsors(business_name, website, logo, image_url)')
            .in('space_type', ['dash_sidebar', 'dash_infeed'])
            .eq('active', true);

        var ads = (r.data || []).map(function (s) {
            var sp = s.sponsors || {};
            return {
                image_url: s.image_url || sp.image_url || sp.logo || '',
                sponsors: sp
            };
        }).filter(function (a) { return a.image_url; });

        if (!ads.length) return true;

        var bloque = bloqueAnuncio(ads[0], 'ad-dash-grupos');
        grupos.insertAdjacentElement('afterend', bloque);

        if (ads.length > 1) {
            var i = 0;
            setInterval(function () {
                if (document.hidden) return;
                i = (i + 1) % ads.length;
                var ad = ads[i];
                var sp = ad.sponsors || {};
                var img = bloque.querySelector('img');
                if (img) img.src = ad.image_url;
                bloque.onclick = function () {
                    if (sp.website) window.open(sp.website, '_blank');
                    else if (window.VV && VV.banner && VV.banner.showAllSponsors) VV.banner.showAllSponsors();
                };
            }, INTERVALO_DASH);
        }

        return true;
    }


    function detalle(ref) {
        var it = _items[ref];
        if (!it) return;

        var el = document.getElementById('vv-detalle-overlay');
        if (el) el.remove();

        // WhatsApp: normalizar el teléfono argentino
        var wa = null;
        if (it.tel) {
            var d = String(it.tel).replace(/\D/g, '');
            if (d.length === 10) d = '549' + d;
            else if (d.length === 11 && d.indexOf('54') !== 0) d = '54' + d;
            if (d.length >= 10) wa = 'https://wa.me/' + d;
        }

        // Mapa: buscar por dirección + barrio
        var mapa = null;
        var donde = [it.direccion, it.barrio].filter(Boolean).join(', ');
        if (donde) {
            mapa = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(donde);
        }


        el = document.createElement('div');
        el.id = 'vv-detalle-overlay';
        el.className = 'modal-overlay active';
        el.style.zIndex = '100001';

        var filas = '';
        if (it.direccion) filas += '<p style="margin:0.35rem 0;font-size:0.9rem;color:#475569;">📍 ' + esc(it.direccion) + '</p>';
        if (it.barrio)    filas += '<p style="margin:0.35rem 0;font-size:0.9rem;color:#475569;">🏘️ ' + esc(it.barrio) + '</p>';
        if (it.horario)   filas += '<p style="margin:0.35rem 0;font-size:0.9rem;color:#475569;">🕐 ' + esc(it.horario) + '</p>';
        if (it.notas)     filas += '<p style="margin:0.35rem 0;font-size:0.9rem;color:#475569;">📝 ' + esc(it.notas) + '</p>';

        var botones = '';
        if (it.tel) {
            botones += '<a href="tel:' + esc(it.tel) + '" style="flex:1;text-align:center;padding:0.65rem;border-radius:10px;background:#3b82f6;color:white;font-weight:700;text-decoration:none;font-size:0.85rem;">📞 Llamar</a>';
        }
        if (wa) {
            botones += '<a href="' + wa + '" target="_blank" rel="noopener" style="flex:1;text-align:center;padding:0.65rem;border-radius:10px;background:#25d366;color:white;font-weight:700;text-decoration:none;font-size:0.85rem;">💬 WhatsApp</a>';
        }
        if (mapa) {
            botones += '<a href="' + mapa + '" target="_blank" rel="noopener" style="flex:1;text-align:center;padding:0.65rem;border-radius:10px;background:#ef4444;color:white;font-weight:700;text-decoration:none;font-size:0.85rem;">🗺️ Mapa</a>';
        }

        el.innerHTML =
            '<div class="modal-form" style="max-width:420px;">' +
                '<h3 style="margin-top:0;">' + (it.emoji || '📌') + ' ' + esc(it.titulo) + '</h3>' +
                filas +
                (it.tel ? '<p style="margin:0.75rem 0;font-size:1rem;font-weight:600;color:#1e293b;">📞 ' + esc(it.tel) + '</p>' : '') +
                '<div style="display:flex;gap:0.5rem;margin-top:1.25rem;flex-wrap:wrap;">' + botones + '</div>' +
                '<button onclick="document.getElementById(\'vv-detalle-overlay\').remove()" style="width:100%;margin-top:0.5rem;padding:0.6rem;border-radius:10px;border:1px solid #cbd5e1;background:white;cursor:pointer;">Cerrar</button>' +
            '</div>';

        document.body.appendChild(el);
        el.onclick = function (e) { if (e.target === el) el.remove(); };
    }


    var WIDGETS = [
        {
            id: 'cultura',
            titulo: 'Cultura, Deportes y Trueque',
            icono: 'fa-palette',
            color: '#a78bfa',
            borde: 'rgba(139,92,246,0.3)',
            verTodo: "VV.utils.showSection('cultural')",
            vacio: 'Todavía no hay eventos culturales.',
            cargar: async function () {
                var r = await supabase.from('cultural_posts').select('*')
                    .order('created_at', { ascending: false }).limit(9);
                return (r.data || []).map(function (p) {
                    return {
                        titulo: p.title || 'Evento',
                        sub: p.neighborhood || p.type || '',
                        img: p.media_url || '',
                        emoji: '🎭',
                        grad: 'linear-gradient(135deg,#7c3aed,#db2777)',
                        onclick: "VV.utils.showSection('cultural')"
                    };
                });
            }
        },
        {
            id: 'mejoras',
            titulo: 'Mejoras del Barrio',
            icono: 'fa-tools',
            color: '#fbbf24',
            borde: 'rgba(245,158,11,0.3)',
            verTodo: "VV.utils.showSection('improvements')",
            vacio: 'Todavía no hay propuestas.',
            cargar: async function () {
                var r = await supabase.from('improvements').select('*')
                    .order('created_at', { ascending: false }).limit(9);
                return (r.data || []).map(function (p) {
                    return {
                        titulo: p.title || 'Propuesta',
                        sub: p.neighborhood || p.status || '',
                        img: p.photo_url || '',
                        emoji: '🔧',
                        grad: 'linear-gradient(135deg,#b45309,#f59e0b)',
                        onclick: "VV.utils.showSection('improvements')"
                    };
                });
            }
        },
                {
            id: 'publicidad',
            titulo: 'Publicidad del Barrio',
            icono: 'fa-bullhorn',
            color: '#fbbf24',
            borde: 'rgba(245,158,11,0.3)',
            verTodo: "VV.banner.showAllSponsors()",
            vacio: 'Espacio disponible para tu comercio.',
            cargar: async function () {
                var r = await supabase.from('sponsor_spaces')
                    .select('*, sponsors(business_name, website)')
                    .in('space_type', ['dash_sidebar', 'dash_infeed'])
                    .eq('active', true);

                 return (r.data || []).map(function (s) {
                    var sp = s.sponsors || {};
                    return {
                        titulo: sp.business_name || 'Publicidad',
                        sub: 'Anunciante',
                        img: s.image_url || sp.image_url || sp.logo || '',
                        emoji: '📢',
                        grad: 'linear-gradient(135deg,#b45309,#f59e0b)',
                        onclick: sp.website
                            ? "window.open('" + sp.website + "','_blank')"
                            : "VV.banner.showAllSponsors()"
                    };
                }).filter(function (x) { return x.img; });

            }
        },

        {
            id: 'servicios',
            titulo: 'Servicios',
            icono: 'fa-handshake',
            color: '#f472b6',
            borde: 'rgba(236,72,153,0.3)',
            verTodo: "VV.utils.showSection('services')",
            vacio: 'Todavía no hay servicios publicados.',
            cargar: async function () {
                var r = await supabase.from('services').select('*')
                    .order('created_at', { ascending: false }).limit(9);
                return (r.data || []).map(function (p) {
                    return {
                        titulo: p.service_name || 'Servicio',
                        sub: p.provider_name || p.neighborhood || '',
                        img: '',
                        emoji: '🛠️',
                        grad: 'linear-gradient(135deg,#be185d,#ec4899)',
                        onclick: "VV.utils.showSection('services')"
                    };
                });
            }
        },
        {
            id: 'anunciantes',
            titulo: 'Sumate como Anunciante',
            icono: 'fa-bullhorn',
            color: '#34d399',
            borde: 'rgba(16,185,129,0.3)',
            verTodo: "VV.banner.showSponsorRequestForm()",
            vacio: '',
            estatico: [
                { titulo: 'Tu comercio en la app', sub: 'Llegá a todo el barrio', emoji: '📢', grad: 'linear-gradient(135deg,#065f46,#10b981)', onclick: "VV.banner.showSponsorRequestForm()" },
                { titulo: 'Espacios disponibles', sub: 'Banner, sidebar e in-feed', emoji: '🖼️', grad: 'linear-gradient(135deg,#065f46,#10b981)', onclick: "VV.banner.showSponsorRequestForm()" },
                { titulo: 'Consultá precios', sub: 'Escribinos', emoji: '💬', grad: 'linear-gradient(135deg,#065f46,#10b981)', onclick: "VV.banner.showSponsorRequestForm()" }
            ]
        },
        {
            id: 'folleto',
            titulo: 'Folleto del Barrio',
            icono: 'fa-file-image',
            color: '#60a5fa',
            borde: 'rgba(59,130,246,0.3)',
            verTodo: "abrirFolletoVisual()",
            vacio: 'Todavía no hay folletos vigentes.',
            cargar: async function () {
                var r = await supabase.from('folleto_imagenes').select('*')
                    .eq('aprobado', true)
                    .gt('expires_at', new Date().toISOString())
                    .order('created_at', { ascending: false }).limit(9);
                return (r.data || []).map(function (p) {
                    return {
                        titulo: p.titulo || 'Folleto',
                        sub: p.neighborhood || p.categoria || '',
                        img: p.image_url || p.url_imagen || '',
                        emoji: '📄',
                        grad: 'linear-gradient(135deg,#1e40af,#3b82f6)',
                        onclick: "abrirFolletoVisual()"
                    };
                });
            }
        },
        {
            id: 'farmacias',
            titulo: 'Farmacias de Turno',
            icono: 'fa-prescription-bottle-medical',
            color: '#f87171',
            borde: 'rgba(239,68,68,0.3)',
            verTodo: "VV.dashboardWidgets.verFarmacias()",
            vacio: 'No hay farmacias de turno ahora.',
            cargar: async function () {
                var ahora = new Date().toISOString();
                var r = await supabase.from('farmacia_turnos')
                    .select('id,desde,hasta,telefono,notas,sponsors(business_name,image_url,logo,neighborhood,contact)')
                    .lte('desde', ahora)
                    .gte('hasta', ahora)
                    .order('hasta', { ascending: true })
                    .limit(9);

                return (r.data || []).map(function (t) {
                    var s = t.sponsors || {};
                    return {
                        titulo: s.business_name || 'Farmacia',
                        sub: s.neighborhood || '',
                        img: s.image_url || s.logo || '',
                        emoji: '💊',
                        grad: 'linear-gradient(135deg,#991b1b,#ef4444)',
                        detalle: true,
                        tel: t.telefono || s.contact || '',
                        direccion: s.neighborhood || '',
                        barrio: s.neighborhood || '',
                        horario: 'Turno hasta ' + new Date(t.hasta).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }),
                        notas: t.notas || ''
                    };
                });
            }

        },
        {
            id: 'vecinos',
            titulo: 'Vecinos del Barrio',
            icono: 'fa-users',
            color: '#38bdf8',
            borde: 'rgba(56,189,248,0.3)',
            verTodo: "VV.utils.showSection('perfiles')",
            vacio: 'Todavía no hay perfiles visibles en tu barrio.',
            cargar: async function () {
                var barrio = (window.VV && VV.data && VV.data.neighborhood) || null;

                var q = supabase.from('directorio_usuarios')
                    .select('id,name,avatar,neighborhood,photo_url,bio')
                    .order('name', { ascending: true })
                    .limit(9);

                if (barrio) q = q.eq('neighborhood', barrio);

                var r = await q;

                return (r.data || []).map(function (u) {
                    var emoji = '👤';
                    try {
                        if (window.VV && VV.avatars && VV.avatars.getUserAvatar) {
                            var a = VV.avatars.getUserAvatar(u.id);
                            if (a && a.emoji) emoji = a.emoji;
                        }
                    } catch (e) {}

                    return {
                        titulo: u.name || 'Vecino',
                        sub: u.bio ? u.bio.slice(0, 40) : (u.neighborhood || ''),
                        img: u.photo_url || '',
                        emoji: emoji,
                        grad: 'linear-gradient(135deg,#0369a1,#38bdf8)',
                        onclick: "VV.utils.showSection('perfiles')"
                    };
                });
            }
        }

    ];


    var estado = {};

    function pintar(id) {
        var grid = document.getElementById('grid-' + id);
        var st = estado[id];
        if (!grid || !st) return;

        var n = Math.min(VISIBLES, st.pool.length);
        var out = [];
        for (var i = 0; i < n; i++) out.push(st.pool[i % st.pool.length]);

        grid.innerHTML = out.map(tarjeta).join('');
    }

    async function cargarWidget(cfg) {
        var grid = document.getElementById('grid-' + cfg.id);
        if (!grid) return;

        try {
            var items = cfg.estatico ? cfg.estatico.slice() : await cfg.cargar();

            if (!items || !items.length) {
                grid.innerHTML = '<p style="text-align:center;color:#94a3b8;grid-column:1/-1;padding:1rem;font-size:0.85rem;">' + esc(cfg.vacio) + '</p>';
                return;
            }

            estado[cfg.id] = { pool: items };
            pintar(cfg.id);

        } catch (e) {
            console.error('Widget ' + cfg.id + ':', e);
            grid.innerHTML = '<p style="text-align:center;color:#ef4444;grid-column:1/-1;padding:1rem;font-size:0.85rem;">Error al cargar</p>';
        }
    }

    function rotar() {
        if (document.hidden) return;

        Object.keys(estado).forEach(function (id) {
            var st = estado[id];
            if (!st || st.pool.length < 2) return;
            st.pool.push(st.pool.shift());
            pintar(id);
        });
    }

    var timer = null;

    function montar() {
        var geo = document.getElementById('geo-status');
        if (!geo) return false;
        if (document.getElementById('widget-cultura')) return true;

        geo.insertAdjacentHTML('afterend', WIDGETS.map(widgetHTML).join(''));

        WIDGETS.forEach(function (cfg) { cargarWidget(cfg); });

        if (timer) clearInterval(timer);
        timer = setInterval(rotar, INTERVALO);
        if (timer) clearInterval(timer);
        timer = setInterval(rotar, INTERVALO);

        inyectarAnuncioGrupos();


        return true;
    }

    function iniciar(intentos) {
        intentos = intentos || 0;
        if (montar()) return;
        if (intentos < 20) setTimeout(function () { iniciar(intentos + 1); }, 300);
    }

    window.VV = window.VV || {};
    window.VV.dashboardWidgets = {
        detalle: detalle,

        recargar: function () {
            WIDGETS.forEach(function (cfg) { cargarWidget(cfg); });
        },

        verFarmacias: function () {
            var ahora = new Date().toISOString();
            supabase.from('farmacia_turnos')
                .select('id,desde,hasta,telefono,notas,sponsors(business_name,neighborhood,contact)')
                .lte('desde', ahora)
                .gte('hasta', ahora)
                .order('hasta', { ascending: true })
                .then(function (r) {
                    var lista = r.data || [];
                    if (!lista.length) { alert('No hay farmacias de turno ahora.'); return; }
                    alert(lista.map(function (t) {
                        var s = t.sponsors || {};
                        return '💊 ' + (s.business_name || 'Farmacia') + '\n' +
                               (s.neighborhood || '') + '\n' +
                               (t.telefono || s.contact || '');
                    }).join('\n\n'));
                });
        }
    };


    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { iniciar(0); });
    } else {
        iniciar(0);
    }
})();
