/* ============================================================
   Widgets del dashboard: Cultura, Mejoras, Servicios,
   Anunciantes, Folleto y Farmacias de turno.
   Se insertan solos después de #geo-status.
   ============================================================ */
(function () {
    'use strict';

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

        return '<div onclick="' + (item.onclick || '') + '" style="cursor:pointer;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:10px;overflow:hidden;">' +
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
                    .order('created_at', { ascending: false }).limit(3);
                return (r.data || []).map(function (p) {
                    return {
                        titulo: pick(p, ['titulo', 'title']) || 'Evento',
                        sub: pick(p, ['neighborhood', 'barrio']),
                        img: pick(p, ['imagen_url', 'image_url']),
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
                    .order('created_at', { ascending: false }).limit(3);
                return (r.data || []).map(function (p) {
                    return {
                        titulo: pick(p, ['titulo', 'title', 'descripcion']) || 'Propuesta',
                        sub: pick(p, ['neighborhood', 'barrio', 'estado', 'status']),
                        img: pick(p, ['imagen_url', 'image_url']),
                        emoji: '🔧',
                        grad: 'linear-gradient(135deg,#b45309,#f59e0b)',
                        onclick: "VV.utils.showSection('improvements')"
                    };
                });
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
                    .order('created_at', { ascending: false }).limit(3);
                return (r.data || []).map(function (p) {
                    return {
                        titulo: pick(p, ['titulo', 'title', 'nombre', 'name']) || 'Servicio',
                        sub: pick(p, ['neighborhood', 'barrio', 'categoria']),
                        img: pick(p, ['imagen_url', 'image_url']),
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
            verTodo: "VV.banner.showAllSponsors()",
            vacio: '',
            estatico: [
                { titulo: 'Tu comercio en la app', sub: 'Llegá a todo el barrio', emoji: '📢', grad: 'linear-gradient(135deg,#065f46,#10b981)', onclick: "VV.banner.showAllSponsors()" },
                { titulo: 'Espacios disponibles', sub: 'Banner, sidebar e in-feed', emoji: '🖼️', grad: 'linear-gradient(135deg,#065f46,#10b981)', onclick: "VV.banner.showAllSponsors()" },
                { titulo: 'Consultá precios', sub: 'Escribinos', emoji: '💬', grad: 'linear-gradient(135deg,#065f46,#10b981)', onclick: "VV.banner.showAllSponsors()" }
            ]
        },
        {
            id: 'folleto',
            titulo: 'Folleto del Barrio',
            icono: 'fa-file-image',
            color: '#60a5fa',
            borde: 'rgba(59,130,246,0.3)',
            verTodo: "VV.utils.showSection('folleto')",
            vacio: 'Todavía no hay folletos vigentes.',
            cargar: async function () {
                var r = await supabase.from('folleto_imagenes').select('*')
                    .eq('aprobado', true)
                    .gt('expires_at', new Date().toISOString())
                    .order('created_at', { ascending: false }).limit(3);
                return (r.data || []).map(function (p) {
                    return {
                        titulo: pick(p, ['titulo', 'title']) || 'Folleto',
                        sub: pick(p, ['neighborhood', 'barrio']),
                        img: pick(p, ['image_url', 'imagen_url']),
                        emoji: '📄',
                        grad: 'linear-gradient(135deg,#1e40af,#3b82f6)',
                        onclick: "VV.utils.showSection('folleto')"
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
            vacio: 'No hay farmacias de turno cargadas.',
            cargar: async function () {
                var hoy = new Date().toISOString().slice(0, 10);
                var r = await supabase.from('farmacias_turno').select('*')
                    .eq('activo', true)
                    .gte('hasta', hoy)
                    .order('desde', { ascending: true }).limit(3);
                return (r.data || []).map(function (f) {
                    return {
                        titulo: f.nombre,
                        sub: (f.direccion || '') + (f.telefono ? ' · ' + f.telefono : ''),
                        emoji: '💊',
                        grad: 'linear-gradient(135deg,#991b1b,#ef4444)',
                        onclick: f.telefono ? "window.location.href='tel:" + f.telefono + "'" : ''
                    };
                });
            }
        }
    ];

    async function cargarWidget(cfg) {
        var grid = document.getElementById('grid-' + cfg.id);
        if (!grid) return;

        var items = [];

        try {
            items = cfg.estatico || (cfg.cargar ? await cfg.cargar() : []);
        } catch (e) {
            console.error('Widget ' + cfg.id + ':', e);
        }

        grid.innerHTML = items.length
            ? items.map(tarjeta).join('')
            : '<p style="text-align:center;color:#94a3b8;grid-column:1/-1;padding:1rem;font-size:0.85rem;">' + esc(cfg.vacio || 'Sin contenido') + '</p>';
    }

    function montar(intentos) {
        intentos = intentos || 0;

        var geo = document.getElementById('geo-status');
        if (!geo) {
            if (intentos < 20) setTimeout(function () { montar(intentos + 1); }, 300);
            return;
        }

        if (document.getElementById('widget-cultura')) return;

        geo.insertAdjacentHTML('afterend', WIDGETS.map(widgetHTML).join(''));
        WIDGETS.forEach(cargarWidget);
    }

    window.VV = window.VV || {};
    window.VV.dashboardWidgets = {
        recargar: function () {
            WIDGETS.forEach(cargarWidget);
        },

        verFarmacias: function () {
            var el = document.createElement('div');
            el.className = 'modal-overlay active';
            el.style.zIndex = '9999';
            el.innerHTML = '<div class="modal-form" style="max-width:520px;">' +
                '<h3 style="margin-top:0;">💊 Farmacias de turno</h3>' +
                '<div id="lista-farmacias"><p style="color:#94a3b8;">Cargando...</p></div>' +
                '<button onclick="this.closest(\'.modal-overlay\').remove()" style="width:100%;margin-top:1rem;padding:0.6rem;border-radius:10px;border:1px solid #cbd5e1;background:white;cursor:pointer;">Cerrar</button>' +
            '</div>';
            document.body.appendChild(el);
            el.onclick = function (e) { if (e.target === el) el.remove(); };

            supabase.from('farmacias_turno').select('*')
                .eq('activo', true)
                .gte('hasta', new Date().toISOString().slice(0, 10))
                .order('desde', { ascending: true })
                .then(function (r) {
                    var cont = document.getElementById('lista-farmacias');
                    var lista = r.data || [];
                    cont.innerHTML = lista.length
                        ? lista.map(function (f) {
                            return '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:0.75rem;margin-bottom:0.5rem;">' +
                                '<div style="font-weight:700;color:#1e293b;">' + esc(f.nombre) + '</div>' +
                                '<div style="font-size:0.8rem;color:#64748b;">' + esc(f.direccion || '') + '</div>' +
                                (f.telefono ? '<a href="tel:' + esc(f.telefono) + '" style="display:inline-block;margin-top:0.4rem;padding:0.35rem 0.8rem;border-radius:8px;background:#ef4444;color:white;text-decoration:none;font-size:0.8rem;">📞 Llamar</a>' : '') +
                                '<div style="font-size:0.7rem;color:#94a3b8;margin-top:0.35rem;">Turno: ' + esc(f.desde) + ' al ' + esc(f.hasta) + '</div>' +
                            '</div>';
                        }).join('')
                        : '<p style="color:#94a3b8;">No hay farmacias de turno cargadas.</p>';
                });
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { montar(0); });
    } else {
        montar(0);
    }
})();
