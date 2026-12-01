/* ============================================================
   js/farmacias.js — Turnos de farmacias (negocios con rubro farmacia)
   ============================================================ */
(function () {
    'use strict';

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function overlay() {
        var el = document.getElementById('vv-farmacia-overlay');
        if (!el) {
            el = document.createElement('div');
            el.id = 'vv-farmacia-overlay';
            el.className = 'modal-overlay';
            document.body.appendChild(el);
        }
        return el;
    }

    var VV_farmacias = {
        misTurnos: async function () {
            var user = (window.VV_ROLES && VV_ROLES.getCurrentUser()) || (window.VV && VV.data && VV.data.user);
            if (!user) { alert('Iniciá sesión'); return; }

            var el = overlay();
            el.innerHTML = '<div class="modal-form"><p style="text-align:center;color:#94a3b8;">Cargando...</p></div>';
            el.classList.add('active');

            var sp = await supabase.from('sponsors')
                .select('id,business_name,rubro,active,approved')
                .eq('user_id', user.id)
                .maybeSingle();

            if (sp.error || !sp.data) {
                el.innerHTML = '<div class="modal-form"><h3>Mis turnos</h3><p>No tenés un negocio registrado.</p>' +
                    '<button class="btn-cancel" onclick="document.getElementById(\'vv-farmacia-overlay\').classList.remove(\'active\')">Cerrar</button></div>';
                return;
            }

            if (sp.data.rubro !== 'farmacia') {
                el.innerHTML = '<div class="modal-form"><h3>Mis turnos</h3><p>Tu negocio no está registrado como farmacia.</p>' +
                    '<button class="btn-cancel" onclick="document.getElementById(\'vv-farmacia-overlay\').classList.remove(\'active\')">Cerrar</button></div>';
                return;
            }

            var turnos = await supabase.from('farmacia_turnos')
                .select('*')
                .eq('sponsor_id', sp.data.id)
                .order('desde', { ascending: false })
                .limit(20);

            var lista = turnos.data || [];
            var ahora = new Date();

            var html = '<div class="modal-form" style="max-width:560px;">';
            html += '<h3>💊 Turnos de ' + esc(sp.data.business_name) + '</h3>';

            html += '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:0.9rem;margin-bottom:1rem;">';
            html += '<div style="font-weight:600;margin-bottom:0.5rem;">Agregar turno</div>';
            html += '<label style="display:block;font-size:0.8rem;margin-bottom:0.2rem;">Desde</label>';
            html += '<input type="datetime-local" id="ft-desde" style="width:100%;padding:0.5rem;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:0.5rem;">';
            html += '<label style="display:block;font-size:0.8rem;margin-bottom:0.2rem;">Hasta</label>';
            html += '<input type="datetime-local" id="ft-hasta" style="width:100%;padding:0.5rem;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:0.5rem;">';
            html += '<label style="display:block;font-size:0.8rem;margin-bottom:0.2rem;">Teléfono</label>';
            html += '<input type="tel" id="ft-telefono" style="width:100%;padding:0.5rem;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:0.5rem;">';
            html += '<label style="display:block;font-size:0.8rem;margin-bottom:0.2rem;">Notas (opcional)</label>';
            html += '<input type="text" id="ft-notas" maxlength="120" style="width:100%;padding:0.5rem;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:0.75rem;">';
            html += '<button onclick="VV.farmacias.agregarTurno(\'' + sp.data.id + '\')" style="width:100%;padding:0.6rem;border-radius:8px;border:none;background:#8b5cf6;color:white;font-weight:700;cursor:pointer;">Agregar turno</button>';
            html += '</div>';

            html += '<div style="font-weight:600;margin-bottom:0.5rem;">Turnos cargados</div>';

            if (!lista.length) {
                html += '<p style="color:#94a3b8;font-size:0.85rem;">Todavía no cargaste turnos.</p>';
            } else {
                html += lista.map(function (t) {
                    var vigente = new Date(t.desde) <= ahora && new Date(t.hasta) >= ahora;
                    return '<div style="border:1px solid ' + (vigente ? '#86efac' : '#e2e8f0') + ';border-radius:8px;padding:0.6rem;margin-bottom:0.4rem;font-size:0.8rem;display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">' +
                        '<div>' +
                            '<div>' + new Date(t.desde).toLocaleString('es-AR') + ' → ' + new Date(t.hasta).toLocaleString('es-AR') + '</div>' +
                            (vigente ? '<div style="color:#16a34a;font-weight:600;">● Vigente ahora</div>' : '') +
                        '</div>' +
                        '<button onclick="VV.farmacias.borrarTurno(\'' + t.id + '\')" style="background:none;border:none;color:#ef4444;cursor:pointer;font-size:1rem;">🗑️</button>' +
                    '</div>';
                }).join('');
            }

            html += '<button class="btn-cancel" style="margin-top:1rem;" onclick="document.getElementById(\'vv-farmacia-overlay\').classList.remove(\'active\')">Cerrar</button>';
            html += '</div>';

            el.innerHTML = html;
        },

        agregarTurno: async function (sponsorId) {
            var desde = document.getElementById('ft-desde').value;
            var hasta = document.getElementById('ft-hasta').value;
            var tel = document.getElementById('ft-telefono').value.trim();
            var notas = document.getElementById('ft-notas').value.trim();

            if (!desde || !hasta) { alert('Completá desde y hasta'); return; }
            if (new Date(hasta) <= new Date(desde)) { alert('"Hasta" debe ser posterior a "Desde"'); return; }

            var res = await supabase.from('farmacia_turnos').insert([{
                sponsor_id: sponsorId,
                desde: new Date(desde).toISOString(),
                hasta: new Date(hasta).toISOString(),
                telefono: tel || null,
                notas: notas || null
            }]);

            if (res.error) { alert('Error: ' + res.error.message); return; }

            VV_farmacias.misTurnos();
        },

        borrarTurno: async function (id) {
            if (!confirm('¿Eliminar este turno?')) return;
            var res = await supabase.from('farmacia_turnos').delete().eq('id', id);
            if (res.error) { alert('Error: ' + res.error.message); return; }
            VV_farmacias.misTurnos();
        }
    };

    // ===== Botón flotante: solo para farmacias =====
    async function montarBoton(intentos) {

        intentos = intentos || 0;

        var user = (window.VV_ROLES && VV_ROLES.getCurrentUser())
                || (window.VV && VV.data && VV.data.user);

        if (!user) {
            if (intentos < 20) setTimeout(function () { montarBoton(intentos + 1); }, 300);
            return;
        }

        if (document.getElementById('vv-farmacia-fab')) return;

        var sp = await supabase.from('sponsors')
            .select('id,rubro,approved,active')
            .eq('user_id', user.id)
            .maybeSingle();

        // Solo si el negocio es farmacia
        if (!sp.data || sp.data.rubro !== 'farmacia') return;

        var b = document.createElement('button');
        b.id = 'vv-farmacia-fab';
        b.innerHTML = '💊';
        b.title = 'Mis turnos de farmacia';
        b.setAttribute('aria-label', 'Mis turnos de farmacia');
        b.style.cssText =
            'position:fixed;bottom:144px;right:16px;width:52px;height:52px;border-radius:50%;' +
            'border:none;background:linear-gradient(135deg,#ef4444,#b91c1c);color:white;' +
            'font-size:1.4rem;cursor:pointer;box-shadow:0 4px 14px rgba(239,68,68,.45);z-index:9000;';
        b.onclick = function () { VV_farmacias.misTurnos(); };

        document.body.appendChild(b);
    }


        window.VV = window.VV || {};
    window.VV.farmacias = VV_farmacias;

    // Intentar al cargar
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { montarBoton(0); });
    } else {
        montarBoton(0);
    }

    // Y cada vez que cambie la sesión (login, logout, refresh)
    if (window.supabase && supabase.auth && supabase.auth.onAuthStateChange) {
        supabase.auth.onAuthStateChange(function (evento, sesion) {
            if (sesion) setTimeout(function () { montarBoton(0); }, 500);
        });
    }

    // Y un reintento periódico por si acaso (cada 10 s, máximo 30 veces)
    var _intentosPeriodicos = 0;
    var _timer = setInterval(function () {
        if (document.getElementById('vv-farmacia-fab') || _intentosPeriodicos++ > 30) {
            clearInterval(_timer);
            return;
        }
        montarBoton(0);
    }, 10000);
})();



