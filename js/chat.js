/* ============================================================
   js/chat.js — Chat entre comprador y vendedor
   ============================================================ */
(function () {
    'use strict';

    var convActual = null;

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function usuario() {
        return (window.VV_ROLES && VV_ROLES.getCurrentUser())
            || (window.VV && VV.data && VV.data.user) || null;
    }

    function overlay(id) {
        var el = document.getElementById(id);
        if (!el) {
            el = document.createElement('div');
            el.id = id;
            el.className = 'modal-overlay active';
            el.style.zIndex = '100001';
            document.body.appendChild(el);
        }
        return el;
    }

    function hora(f) {
        return new Date(f).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
    }

    var VV_chat = {
        // Abrir (o crear) la conversación de un producto
        consultar: async function (productoId, vendedorId) {
            var yo = usuario();
            if (!yo) { alert('Iniciá sesión para consultar'); return; }
            if (yo.id === vendedorId) { alert('Es tu propio producto'); return; }

            var existe = await supabase.from('chat_conversaciones')
                .select('id')
                .eq('producto_id', productoId)
                .eq('comprador_id', yo.id)
                .eq('vendedor_id', vendedorId)
                .maybeSingle();

            var convId = existe.data && existe.data.id;

            if (!convId) {
                var nueva = await supabase.from('chat_conversaciones')
                    .insert([{ producto_id: productoId, comprador_id: yo.id, vendedor_id: vendedorId }])
                    .select('id').single();

                if (nueva.error) { alert('Error: ' + nueva.error.message); return; }
                convId = nueva.data.id;
            }

            VV_chat.abrir(convId);
        },

        abrir: async function (convId) {
            convActual = convId;
            var el = overlay('chat-overlay');
            el.innerHTML = '<div class="modal-form" style="max-width:520px;"><p style="text-align:center;color:#94a3b8;">Cargando...</p></div>';

            var conv = await supabase.from('chat_conversaciones')
                .select('id,producto_id,comprador_id,vendedor_id,products(product)')
                .eq('id', convId).single();

            if (conv.error) {
                el.innerHTML = '<div class="modal-form"><p style="color:#ef4444;">Error: ' + esc(conv.error.message) + '</p></div>';
                return;
            }

            var c = conv.data;
            var yo = usuario().id;
            var otro = c.comprador_id === yo ? c.vendedor_id : c.comprador_id;

            var nombreOtro = 'Vecino';
            var u = await supabase.from('users').select('name').eq('id', otro).maybeSingle();
            if (u.data && u.data.name) nombreOtro = u.data.name;

            var tituloProd = c.products && c.products.product ? c.products.product : 'Consulta';

            el.innerHTML =
                '<div class="modal-form" style="max-width:520px;display:flex;flex-direction:column;height:80vh;">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">' +
                        '<div style="min-width:0;">' +
                            '<h3 style="margin:0;font-size:1rem;">💬 ' + esc(nombreOtro) + '</h3>' +
                            '<p style="margin:0;font-size:0.75rem;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' +
                                esc(tituloProd) + '</p>' +
                        '</div>' +
                        '<button onclick="document.getElementById(\'chat-overlay\').remove()" ' +
                        'style="background:none;border:none;font-size:1.3rem;cursor:pointer;color:#94a3b8;">✕</button>' +
                    '</div>' +
                    '<div id="chat-lista" style="flex:1;overflow-y:auto;border:1px solid #e2e8f0;border-radius:10px;padding:0.75rem;background:#f8fafc;margin-bottom:0.5rem;"></div>' +
                    '<div style="display:flex;gap:0.5rem;">' +
                        '<input id="chat-input" type="text" maxlength="500" placeholder="Escribí un mensaje..." ' +
                            'style="flex:1;padding:0.6rem;border:1px solid #cbd5e1;border-radius:8px;" ' +
                            'onkeydown="if(event.key===\'Enter\')VV.chat.enviar()">' +
                        '<button onclick="VV.chat.enviar()" style="padding:0.6rem 1rem;border-radius:8px;border:none;' +
                            'background:#8b5cf6;color:white;font-weight:700;cursor:pointer;">Enviar</button>' +
                    '</div>' +
                '</div>';

            el.onclick = function (e) { if (e.target === el) el.remove(); };

            await VV_chat.cargar();
        },

        cargar: async function () {
            if (!convActual) return;
            var cont = document.getElementById('chat-lista');
            if (!cont) return;

            var r = await supabase.from('chat_mensajes')
                .select('id,autor_id,contenido,created_at')
                .eq('conversacion_id', convActual)
                .order('created_at', { ascending: true })
                .limit(200);

            var msgs = r.data || [];
            var yo = usuario().id;

            cont.innerHTML = msgs.length
                ? msgs.map(function (m) {
                    var mio = m.autor_id === yo;
                    return '<div style="display:flex;justify-content:flex-end;margin-bottom:0.4rem;">' +
                        '<div style="max-width:78%;padding:0.45rem 0.7rem;border-radius:10px;font-size:0.85rem;' +
                            (mio ? 'background:#8b5cf6;color:white;' : 'background:white;border:1px solid #e2e8f0;color:#1e293b;') + '">' +
                            esc(m.contenido) +
                            '<div style="font-size:0.65rem;opacity:0.7;margin-top:0.15rem;">' + hora(m.created_at) + '</div>' +
                        '</div>' +
                    '</div>';
                }).join('')
                : '<p style="color:#94a3b8;font-size:0.85rem;text-align:center;">Todavía no hay mensajes. ¡Escribí el primero!</p>';

            cont.scrollTop = cont.scrollHeight;
        },

        enviar: async function () {
            var input = document.getElementById('chat-input');
            var texto = (input.value || '').trim();
            if (!texto || !convActual) return;

            input.value = '';

            var r = await supabase.from('chat_mensajes').insert([{
                conversacion_id: convActual,
                autor_id: usuario().id,
                contenido: texto
            }]);

            if (r.error) { alert('Error: ' + r.error.message); return; }

            await VV_chat.cargar();
        },

        bandeja: async function () {
            var yo = usuario();
            if (!yo) { alert('Iniciá sesión'); return; }

            var el = overlay('chat-bandeja');
            el.innerHTML = '<div class="modal-form" style="max-width:520px;"><p style="text-align:center;color:#94a3b8;">Cargando...</p></div>';

            var r = await supabase.from('chat_conversaciones')
                .select('id,producto_id,comprador_id,vendedor_id,updated_at,products(product)')
                .or('comprador_id.eq.' + yo.id + ',vendedor_id.eq.' + yo.id)
                .order('updated_at', { ascending: false })
                .limit(30);

            var lista = r.data || [];

            el.innerHTML =
                '<div class="modal-form" style="max-width:520px;">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem;">' +
                        '<h3 style="margin:0;">💬 Mis conversaciones</h3>' +
                        '<button onclick="document.getElementById(\'chat-bandeja\').remove()" ' +
                        'style="background:none;border:none;font-size:1.3rem;cursor:pointer;color:#94a3b8;">✕</button>' +
                    '</div>' +
                    (lista.length
                        ? lista.map(function (c) {
                            var prod = c.products && c.products.product ? c.products.product : 'Consulta';
                            return '<div onclick="document.getElementById(\'chat-bandeja\').remove(); VV.chat.abrir(\'' + c.id + '\')" ' +
                                'style="padding:0.7rem;border-bottom:1px solid #e2e8f0;cursor:pointer;">' +
                                '<div style="font-weight:600;font-size:0.9rem;color:#1e293b;">' + esc(prod) + '</div>' +
                                '<div style="font-size:0.75rem;color:#64748b;">' +
                                    (c.vendedor_id === yo.id ? 'Sos el vendedor' : 'Sos el comprador') +
                                '</div>' +
                            '</div>';
                        }).join('')
                        : '<p style="color:#94a3b8;text-align:center;padding:2rem;">No tenés conversaciones todavía.</p>') +
                '</div>';

             el.onclick = function (e) { if (e.target === el) el.remove(); };
        }
    };

    function montarBoton(intentos) {

        intentos = intentos || 0;
        var yo = usuario();
        if (!yo) {
            if (intentos < 20) setTimeout(function () { montarBoton(intentos + 1); }, 400);
            return;
        }
        if (document.getElementById('chat-fab')) return;

        var b = document.createElement('button');
        b.id = 'chat-fab';
        b.innerHTML = '💬';
        b.title = 'Mis conversaciones';
        b.style.cssText =
            'position:fixed;bottom:144px;left:16px;width:48px;height:48px;border-radius:50%;' +
            'border:none;background:linear-gradient(135deg,#8b5cf6,#6d28d9);color:white;' +
            'font-size:1.3rem;cursor:pointer;box-shadow:0 4px 14px rgba(139,92,246,.45);z-index:9000;';
        b.onclick = function () { VV_chat.bandeja(); };
        document.body.appendChild(b);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { montarBoton(0); });
    } else {
        montarBoton(0);
    }

    window.VV = window.VV || {};

    window.VV.chat = VV_chat;
})();
