/* ============================================================
   js/novedades.js — Feed cruzado de novedades del barrio
   ============================================================ */
(function () {
    'use strict';

    var MAX = 20;

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function hace(fecha) {
        var d = new Date(fecha);
        var seg = Math.floor((Date.now() - d.getTime()) / 1000);
        if (seg < 60) return 'ahora';
        if (seg < 3600) return 'hace ' + Math.floor(seg / 60) + ' min';
        if (seg < 86400) return 'hace ' + Math.floor(seg / 3600) + ' h';
        if (seg < 604800) return 'hace ' + Math.floor(seg / 86400) + ' d';
        return d.toLocaleDateString('es-AR', { day: '2-digit', month: 'short' });
    }

    var FUENTES = [
        {
            tabla: 'products',
            select: 'id,product,created_at,neighborhood',
            tipo: 'Producto', icono: '🛒', color: '#10b981',
            ver: "VV.utils.showSection('shopping')"
        },
        {
            tabla: 'cultural_posts',
            select: 'id,title,created_at,neighborhood',
            tipo: 'Evento', icono: '🎭', color: '#8b5cf6',
            ver: "VV.utils.showSection('cultural')"
        },
        {
            tabla: 'folleto_imagenes',
            select: 'id,titulo,created_at,neighborhood',
            tipo: 'Folleto', icono: '📄', color: '#f59e0b',
            ver: "abrirFolletoVisual()"
        },
        {
            tabla: 'grupo_publicaciones',
            select: 'id,titulo,created_at',
            tipo: 'Grupo', icono: '👥', color: '#38bdf8',
            ver: "VV.grupos.abrir()",
            filtro: { visibilidad: 'barrio' }
        },
        {
            tabla: 'sponsors',
            select: 'id,business_name,created_at,neighborhood',
            tipo: 'Comercio', icono: '📢', color: '#34d399',
            filtro: { active: true },
            verFn: function (item) {
                return "VV.banner.showSponsorCard('" + item.id + "')";
            }
        }
        
    ];

    async function cargar() {
        var resultados = await Promise.all(FUENTES.map(async function (f) {
            var q = supabase.from(f.tabla)
                .select(f.select)
                .order('created_at', { ascending: false })
                .limit(2);

            if (f.filtro) {
                Object.keys(f.filtro).forEach(function (k) { q = q.eq(k, f.filtro[k]); });
            }

            var r = await q;

            return (r.data || []).map(function (item) {
                return {
                    id: f.tabla + '-' + item.id,
                    tipo: f.tipo,
                    icono: f.icono,
                    color: f.color,
                    titulo: item.title || item.titulo || item.name || item.business_name || 'Sin título',
                    barrio: item.neighborhood || '',
                    fecha: item.created_at,
                    ver: f.verFn ? f.verFn(item) : f.ver
                    titulo: item.title || item.titulo || item.name || item.business_name || item.product || 'Sin título',


                };
            });
        }));

        var todo = [].concat.apply([], resultados);
        todo.sort(function (a, b) { return new Date(b.fecha) - new Date(a.fecha); });
        return todo.slice(0, MAX);
    }

    function itemHTML(n) {
        return '<div onclick="' + n.ver + '" style="display:flex;gap:0.6rem;align-items:flex-start;' +
            'padding:0.6rem 0;border-bottom:1px solid rgba(255,255,255,0.08);cursor:pointer;">' +
            '<div style="width:32px;height:32px;flex-shrink:0;border-radius:50%;background:' + n.color +
                '22;display:flex;align-items:center;justify-content:center;font-size:1rem;">' + n.icono + '</div>' +
            '<div style="flex:1;min-width:0;">' +
                '<div style="font-size:0.85rem;color:#f1f5f9;font-weight:600;white-space:nowrap;' +
                    'overflow:hidden;text-overflow:ellipsis;">' + esc(n.titulo) + '</div>' +
                '<div style="font-size:0.7rem;color:#94a3b8;margin-top:0.1rem;">' +
                    esc(n.tipo) + (n.barrio ? ' · ' + esc(n.barrio) : '') + ' · ' + hace(n.fecha) +
                '</div>' +
            '</div>' +
        '</div>';
    }

    var VV_novedades = {
        verTodo: async function () {
            var el = document.getElementById('novedades-overlay');
            if (el) el.remove();

            el = document.createElement('div');
            el.id = 'novedades-overlay';
            el.className = 'modal-overlay active';
            el.style.zIndex = '100001';
            el.innerHTML = '<div class="modal-form" style="max-width:520px;">' +
                '<p style="text-align:center;color:#94a3b8;">Cargando novedades...</p></div>';
            document.body.appendChild(el);
            el.onclick = function (e) { if (e.target === el) el.remove(); };

            var lista = await cargar();

            el.innerHTML = '<div class="modal-form" style="max-width:520px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem;">' +
                    '<h3 style="margin:0;">📰 Novedades del Barrio</h3>' +
                    '<button onclick="document.getElementById(\'novedades-overlay\').remove()" ' +
                    'style="background:none;border:none;font-size:1.3rem;cursor:pointer;color:#94a3b8;">✕</button>' +
                '</div>' +
                (lista.length
                    ? lista.map(itemHTML).join('')
                    : '<p style="color:#94a3b8;text-align:center;padding:2rem;">Todavía no hay novedades.</p>') +
            '</div>';
        },

        recargar: async function () {
            var cont = document.getElementById('novedades-lista');
            if (!cont) return;

            var lista = await cargar();

            cont.innerHTML = lista.length
                ? lista.slice(0, 5).map(itemHTML).join('')
                : '<p style="color:#94a3b8;font-size:0.85rem;padding:0.5rem 0;">Todavía no hay novedades.</p>';
        }
    };

    function montar(intentos) {
        intentos = intentos || 0;

        var ancla = document.getElementById('welcome-banner');
        if (!ancla) {
            if (intentos < 25) setTimeout(function () { montar(intentos + 1); }, 400);
            return;
        }

        if (document.getElementById('widget-novedades')) return;

        var div = document.createElement('div');
        div.id = 'widget-novedades';
        div.className = 'dashboard-widget';
        div.style.cssText =
            'margin:1rem 0;background:linear-gradient(135deg,rgba(30,41,59,0.95),rgba(15,23,42,0.9));' +
            'border-radius:16px;padding:1rem;border:1px solid rgba(148,163,184,0.3);';

        div.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">' +
                '<h3 style="margin:0;display:flex;align-items:center;gap:0.5rem;color:#f1f5f9;font-size:1.1rem;">' +
                    '<i class="fas fa-newspaper" style="color:#94a3b8;"></i> Novedades del Barrio' +
                '</h3>' +
                '<button class="btn-primary" onclick="VV.novedades.verTodo()" ' +
                'style="font-size:0.8rem;padding:0.4rem 0.8rem;white-space:nowrap;">Ver todo →</button>' +
            '</div>' +
            '<div id="novedades-lista">' +
                '<p style="color:#94a3b8;font-size:0.85rem;padding:0.5rem 0;">Cargando...</p>' +
            '</div>';

        ancla.insertAdjacentElement('afterend', div);
        VV_novedades.recargar();
    }

    window.VV = window.VV || {};
    window.VV.novedades = VV_novedades;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { montar(0); });
    } else {
        montar(0);
    }
})();
