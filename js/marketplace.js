// ========== MÓDULO MARKETPLACE ==========

// Función helper para normalizar nombres de barrios
const normalizeNeighborhood = (name) => {
    return name?.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim() || '';
};

// Función helper para comparar barrios (ignora tildes y mayúsculas)
const isSameNeighborhood = (neighborhood1, neighborhood2) => {
    return normalizeNeighborhood(neighborhood1) === normalizeNeighborhood(neighborhood2);
};

VV.marketplace = {
    // Cargar mis productos
    load() {
        const container = document.getElementById('my-products');
        const myProducts = VV.data.products.filter(p => p.seller_id === VV.data.user?.id);

        if (myProducts.length === 0) {
            container.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--gray-600);">
                    <i class="fas fa-store" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                    <h3>No tienes productos publicados</h3>
                    <p>Comienza vendiendo tu primer producto</p>
                    <button class="btn-primary" onclick="VV.marketplace.showForm()" style="margin: 1rem auto; width: auto;">
                        <i class="fas fa-plus"></i> Publicar Producto
                    </button>
                </div>
            `;
            return;
        }

        container.innerHTML = myProducts.map(p => `
            <div class="product-card">
		${p.image_url ? `<img src="${p.image_url}" alt="${sanitizeText(p.product)}" style="width:100%;height:180px;object-fit:cover;border-radius:8px 8px 0 0;">` : ''}
                <div class="card-header">
                    <h3>${p.product}</h3>
                    ${p.featured ? '<span class="badge featured">Destacado</span>' : ''}
                </div>
                <p><strong>Negocio:</strong> ${p.business}</p>
                <p><strong>Dirección:</strong> ${p.business_address || 'No especificada'}</p>
                <p><strong>Categoría:</strong> ${p.category}</p>
                <p style="color: var(--gray-600); margin: 0.5rem 0;">${p.description || ''}</p>
                <div class="card-footer">
                    <div class="price">
                        <span class="price-amount">$${p.price}</span>
                        <span class="price-unit">/ ${p.unit}</span>
                    </div>
                    <div class="contact">
                        <i class="fas fa-phone"></i> ${p.contact}
                    </div>
                </div>
                <div class="card-actions">
                    <button class="btn-edit" onclick="VV.marketplace.showForm('${p.id}')">
                        <i class="fas fa-edit"></i> Editar
                    </button>
                    ${!p.featured ? `
                    <button class="btn-primary" onclick="VV.featured.requestFeatured('${p.id}')" style="background: var(--warning-yellow); color: var(--gray-800);">
                        <i class="fas fa-star"></i> Solicitar Destacar
                    </button>

                    ` : `
                        <span class="badge" style="background: var(--warning-yellow); color: var(--gray-800); padding: 0.5rem 1rem;">
                            <i class="fas fa-star"></i> Destacado
                        </span>
                    `}
                    <button class="btn-delete" onclick="VV.marketplace.deleteProduct('${p.id}')">
                        <i class="fas fa-trash"></i> Eliminar
                    </button>
                </div>
            </div>
        `).join('');
    },

    // Cargar todos los productos (comprar)
    loadShopping() {
        const container = document.getElementById('all-products');
        if (!container) return;

        // Si el cache está vacío, cargarlo primero (una sola vez)
        if (VV.avatars && Object.keys(VV.avatars.tierCache).length === 0 && !VV.avatars._cacheLoading) {
            VV.avatars._cacheLoading = true;
            VV.avatars.loadAvatarCache().finally(() => {
                VV.avatars._cacheLoading = false;
                VV.marketplace.loadShopping();
            });
            return;
        }

        const busqueda = (document.getElementById('product-search')?.value || '').trim().toLowerCase();
        const categoria = (document.getElementById('category-filter')?.value || '').trim();

        const neighborhoodProducts = VV.data.products.filter(p => {
            if (p.neighborhood && !isSameNeighborhood(p.neighborhood, VV.data.neighborhood)) return false;

            if (categoria && (p.category || '') !== categoria) return false;

            if (busqueda) {
                const texto = ((p.product || '') + ' ' + (p.description || '') + ' ' + (p.category || '')).toLowerCase();
                if (!texto.includes(busqueda)) return false;
            }

            return true;
        }).sort((a, b) => {

            const aVIP = VV.avatars.getUserTier(a.seller_id) === 'vip';
            const bVIP = VV.avatars.getUserTier(b.seller_id) === 'vip';
            if (aVIP && !bVIP) return -1;
            if (bVIP && !aVIP) return 1;
            if (a.featured && !b.featured) return -1;
            if (b.featured && !a.featured) return 1;
            return 0;
        });

        if (neighborhoodProducts.length === 0) {
            const filtrando = busqueda || categoria;
            container.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--gray-600);">
                    <i class="fas ${filtrando ? 'fa-search' : 'fa-shopping-bag'}" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                    <h3>${filtrando ? 'No encontramos resultados' : 'No hay productos en tu barrio'}</h3>
                    <p>${filtrando ? 'Probá con otra palabra o categoría.' : 'Sé el primero en publicar productos en ' + VV.data.neighborhood}</p>
                </div>
            `;
            return;
        }


        container.innerHTML = neighborhoodProducts.map(p => {
            const isOwner = p.seller_id === VV.data.user.id;
            const canModerate = VV.utils.canModerate();
            const sellerTier = VV.avatars.getUserTier(p.seller_id);
            const isVIP = sellerTier === 'vip';
            const tierConfig = VV.avatars.tierConfig[sellerTier];

            return `
            <div class="product-card" style="${isVIP ? 'border: 2px solid #f59e0b; box-shadow: 0 2px 12px rgba(245, 158, 11, 0.25); position: relative;' : ''}">
                ${isVIP ? `<div style="position: absolute; top: -8px; right: 12px; background: linear-gradient(135deg, #fbbf24, #f59e0b); color: white; font-size: 0.7rem; font-weight: 700; padding: 0.15rem 0.6rem; border-radius: 10px; box-shadow: 0 2px 6px rgba(0,0,0,0.2); z-index: 1;">💎 VIP</div>` : ''}
                ${p.image_url ? `<img src="${p.image_url}" alt="${p.product}" style="width:100%;height:180px;object-fit:cover;border-radius:8px 8px 0 0;">` : ''}
                <div class="card-header">
                    <h3>${p.product}</h3>
                    ${p.featured ? '<span class="badge featured">⭐ Destacado</span>' : ''}
                    <span class="badge" style="background: linear-gradient(135deg, #3b82f6, #8b5cf6); color: white;">🔖 Reservable</span>
                    <span class="badge quality-${p.quality.toLowerCase().replace(' ', '-')}">${p.quality}</span>
                </div>
                <div style="display: flex; align-items: center; gap: 0.5rem; margin: 0.5rem 0;">
                    <div style="flex-shrink: 0;">${VV.avatars.getAvatarWithFrame(p.seller_id, 36)}</div>
                    <div>
                        <p style="margin: 0; font-size: 0.85rem;"><strong style="${isVIP ? 'color: #d97706;' : ''}">${p.seller_name}</strong></p>
                        <span style="font-size: 0.7rem; background: ${tierConfig.gradient}; color: white; padding: 0.1rem 0.35rem; border-radius: 6px;">${tierConfig.badge} ${tierConfig.label}</span>
                    </div>
                </div>
                <p><strong>Negocio:</strong> ${p.business}</p>
                <p><strong>Dirección:</strong> ${p.business_address || 'No especificada'}</p>
                <button onclick="VV.map.showBusinessLocationById('${p.id}')" style="width: 100%; margin-top: 0.5rem; padding: 0.5rem; background: linear-gradient(135deg, #10b981, #059669); color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 0.85rem;">
                    <i class="fas fa-map-marker-alt"></i> Ver ubicación en el mapa
                </button>
                <p><strong>Categoría:</strong> ${p.category}</p>
                <p style="color: var(--gray-600); margin: 0.5rem 0;">${p.description || ''}</p>
                <div class="card-footer">
                    <div class="price">
                        <span class="price-amount">$${p.price}</span>
                        <span class="price-unit">/ ${p.unit}</span>
                    </div>
                    <div class="contact">
                        <i class="fas fa-phone"></i> ${p.contact}
                    </div>
                </div>
                <div id="collab-prices-${p.id}" class="collab-prices-container" style="display: none; padding: 0.75rem; background: var(--gray-50); border: 1px dashed var(--gray-300); border-radius: 8px; margin-top: 0.5rem;">
                </div>
                <div style="text-align: right; margin-top: 0.25rem; margin-bottom: 0.5rem;">
                    <button class="btn-text" onclick="VV.marketplace.showCollabPriceForm('${p.id}', '${p.product.replace(/'/g, "\\'")}')" style="background: none; border: none; color: var(--primary-purple); font-size: 0.8rem; cursor: pointer; text-decoration: underline;">
                        <i class="fas fa-search-dollar"></i> ¿Lo viste más barato?
                    </button>
                </div>
                ${isOwner ? `
                    <div class="card-actions" style="margin-top: 1rem;">
                        <button class="btn-edit" onclick="VV.marketplace.showForm('${p.id}')">
                            <i class="fas fa-edit"></i> Editar
                        </button>
                        <button class="btn-delete" onclick="VV.marketplace.deleteProduct('${p.id}')">
                            <i class="fas fa-trash"></i> Eliminar
                        </button>
                    </div>
                ` : canModerate ? `
                    <div style="margin-top: 1rem;">
                        <button class="btn-primary" onclick="event.stopPropagation(); VV.chat.consultar('${p.id}', '${p.seller_id}')" style="width: 100%; margin-bottom: 0.5rem;">
                            <i class="fas fa-comment"></i> Consultar al vendedor
                        </button>
                        <button class="btn-delete" onclick="VV.marketplace.deleteProduct('${p.id}')" style="width: 100%;">

                            <i class="fas fa-trash"></i> Eliminar (Moderador)
                        </button>
                    </div>
                ` : `
                    <button class="btn-primary" onclick="event.stopPropagation(); VV.chat.consultar('${p.id}', '${p.seller_id}')" style="width: 100%; margin-top: 1rem;">
                        <i class="fas fa-comment"></i> Consultar al vendedor
                    </button>
                    <div class="quantity-input" style="margin-top: 1rem;">

                        <label style="font-size: 0.85rem; color: var(--gray-600);">Cantidad:</label>
                        <input type="number" id="qty-${p.id}" min="0.01" step="0.01" value="1" style="width: 100%; padding: 0.5rem; border: 1px solid var(--gray-300); border-radius: 4px; margin: 0.25rem 0;">
                    </div>
                    <button class="btn-primary" onclick="VV.reservations.create('${p.id}')" style="width: 100%; margin-top: 0.5rem; background: linear-gradient(135deg, var(--primary-blue), var(--primary-purple));">
                        <i class="fas fa-calendar-check"></i> Reservar
                    </button>
                    <div style="display: flex; gap: 0.5rem; margin-top: 0.5rem;">
                        <button class="btn-secondary" onclick="VV.marketplace.addToCart('${p.id}')" style="flex: 1; font-size: 0.85rem;">
                            <i class="fas fa-plus"></i> Agenda
                        </button>
                        <button class="btn-secondary" onclick="VV.marketplace.compareProduct('${p.product}')" style="flex: 1; font-size: 0.85rem;">
                            <i class="fas fa-balance-scale"></i> Comparar
                        </button>
                    </div>
                `}
                <div style="text-align:right;margin-top:0.5rem;">
                    <button onclick="denunciarPublicacion('${p.id}', 'marketplace')" style="background:transparent;border:none;color:#94a3b8;cursor:pointer;font-size:0.7rem;">🚩 Denunciar</button>
                </div>
            </div>
        `;
        }).join('');

        VV.marketplace.setupFilters();
        VV.marketplace.updateCart();
        VV.marketplace.loadPopularProducts();

        setTimeout(() => {
            if (typeof VV.marketplace.loadCollabPrices === 'function') {
                VV.marketplace.loadCollabPrices(neighborhoodProducts);
            }
        }, 100);
    },

    // Setup filtros
    setupFilters() {
        const categoryFilter = document.getElementById('category-filter');
        const categories = [...new Set(VV.data.products.map(p => p.category))];

        categoryFilter.innerHTML = '<option value="">Todas las categorías</option>';
        categories.forEach(cat => {
            categoryFilter.innerHTML += `<option value="${cat}">${cat}</option>`;
        });

        document.getElementById('product-search').oninput = VV.marketplace.filterProducts;
        categoryFilter.onchange = VV.marketplace.filterProducts;
    },

    // Filtrar productos
    filterProducts() {
        if (VV.avatars && Object.keys(VV.avatars.tierCache).length === 0 && !VV.avatars._cacheLoading) {
            VV.avatars._cacheLoading = true;
            VV.avatars.loadAvatarCache().finally(() => {
                VV.avatars._cacheLoading = false;
                VV.marketplace.filterProducts();
            });
            return;
        }

        const search = document.getElementById('product-search').value.toLowerCase();


        const category = document.getElementById('category-filter').value;

        let filtered = VV.data.products.filter(p =>
            !p.neighborhood || isSameNeighborhood(p.neighborhood, VV.data.neighborhood)
        ).sort((a, b) => {
            const aVIP = VV.avatars.getUserTier(a.seller_id) === 'vip';
            const bVIP = VV.avatars.getUserTier(b.seller_id) === 'vip';
            if (aVIP && !bVIP) return -1;
            if (bVIP && !aVIP) return 1;
            if (a.featured && !b.featured) return -1;
            if (b.featured && !a.featured) return 1;
            return 0;
        });

        if (search) {
            filtered = filtered.filter(p =>
                p.product.toLowerCase().includes(search) ||
                p.business.toLowerCase().includes(search) ||
                p.seller_name.toLowerCase().includes(search)
            );
        }

        if (category) {
            filtered = filtered.filter(p => p.category === category);
        }

        const container = document.getElementById('all-products');
        if (filtered.length === 0) {
            container.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--gray-600);"><i class="fas fa-search" style="font-size: 3rem; opacity: 0.5;"></i><h3>No se encontraron productos</h3></div>';
            return;
        }

        container.innerHTML = filtered.map(p => {
            const sellerTier = VV.avatars.getUserTier(p.seller_id);
            const isVIP = sellerTier === 'vip';
            const tierConfig = VV.avatars.tierConfig[sellerTier];

            return `
            <div class="product-card" style="${isVIP ? 'border: 2px solid #f59e0b; box-shadow: 0 2px 12px rgba(245, 158, 11, 0.25); position: relative;' : ''}">
                ${isVIP ? `<div style="position: absolute; top: -8px; right: 12px; background: linear-gradient(135deg, #fbbf24, #f59e0b); color: white; font-size: 0.7rem; font-weight: 700; padding: 0.15rem 0.6rem; border-radius: 10px; box-shadow: 0 2px 6px rgba(0,0,0,0.2); z-index: 1;">💎 VIP</div>` : ''}
                ${p.image_url ? `<img src="${p.image_url}" alt="${p.product}" style="width:100%;height:180px;object-fit:cover;border-radius:8px 8px 0 0;">` : ''}
                <div class="card-header">
                    <h3>${p.product}</h3>
                    ${p.featured ? '<span class="badge featured">Destacado</span>' : ''}
                    <span class="badge quality-${p.quality.toLowerCase().replace(' ', '-')}">${p.quality}</span>
                </div>
                <div style="display: flex; align-items: center; gap: 0.5rem; margin: 0.5rem 0;">
                    <div style="flex-shrink: 0;">${VV.avatars.getAvatarWithFrame(p.seller_id, 36)}</div>
                    <div>
                        <p style="margin: 0; font-size: 0.85rem;"><strong style="${isVIP ? 'color: #d97706;' : ''}">${p.seller_name}</strong></p>
                        <span style="font-size: 0.7rem; background: ${tierConfig.gradient}; color: white; padding: 0.1rem 0.35rem; border-radius: 6px;">${tierConfig.badge} ${tierConfig.label}</span>
                    </div>
                </div>
                <p><strong>Negocio:</strong> ${p.business}</p>
                <p><strong>Categoría:</strong> ${p.category}</p>
                <button onclick="VV.map.showBusinessLocationById('${p.id}')" style="width: 100%; margin-top: 0.5rem; padding: 0.5rem; background: linear-gradient(135deg, #10b981, #059669); color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 0.85rem;">
                    <i class="fas fa-map-marker-alt"></i> Ver ubicación en el mapa
                </button>
                <p style="color: var(--gray-600); margin: 0.5rem 0;">${p.description || ''}</p>
                <div class="card-footer">
                    <div class="price">
                        <span class="price-amount">$${p.price}</span>
                        <span class="price-unit">/ ${p.unit}</span>
                    </div>
                    <div class="contact">
                        <i class="fas fa-phone"></i> ${p.contact}
                    </div>
                </div>
                <div id="collab-prices-filtered-${p.id}" class="collab-prices-container" style="display: none; padding: 0.75rem; background: var(--gray-50); border: 1px dashed var(--gray-300); border-radius: 8px; margin-top: 0.5rem;">
                </div>
                <div style="text-align: right; margin-top: 0.25rem; margin-bottom: 0.5rem;">
                    <button class="btn-text" onclick="VV.marketplace.showCollabPriceForm('${p.id}', '${p.product.replace(/'/g, "\\'")}')" style="background: none; border: none; color: var(--primary-purple); font-size: 0.8rem; cursor: pointer; text-decoration: underline;">
                        <i class="fas fa-search-dollar"></i> ¿Lo viste más barato?
                    </button>
                </div>
                ${p.seller_id !== VV.data.user.id ? `
                <button class="btn-primary" onclick="event.stopPropagation(); VV.chat.consultar('${p.id}', '${p.seller_id}')" style="width: 100%; margin-top: 1rem;">
                    <i class="fas fa-comment"></i> Consultar al vendedor
                </button>
                ` : ''}
                <div class="quantity-input" style="margin-top: 1rem;">
                    <label style="font-size: 0.85rem; color: var(--gray-600);">Cantidad:</label>
                    <input type="number" id="qty-${p.id}" min="0.01" step="0.01" value="1" style="width: 100%; padding: 0.5rem; border: 1px solid var(--gray-300); border-radius: 4px; margin: 0.25rem 0;">
                </div>
                <button class="btn-primary" onclick="VV.marketplace.addToCart('${p.id}')" style="width: 100%; margin-top: 0.5rem;">
                    <i class="fas fa-plus"></i> Agregar a Agenda
                </button>

                <button class="btn-secondary" onclick="VV.marketplace.compareProduct('${p.product}')" style="width: 100%; margin-top: 0.5rem;">
                    <i class="fas fa-balance-scale"></i> Comparar Precios
                </button>
            </div>
        `;
        }).join('');

        setTimeout(() => {
            if (typeof VV.marketplace.loadCollabPrices === 'function') {
                VV.marketplace.loadCollabPrices(filtered);
            }
        }, 100);
    },


    // Mostrar formulario
    showForm(productId = null) {
        window.scrollTo({ top: 0, behavior: 'smooth' });

        const product = productId ? VV.data.products.find(p => p.id === productId) : null;
        const isEdit = product !== null;

        // Verificar si el usuario ya tiene un nombre de negocio registrado
        const userBusinessName = VV.data.user.business_name || '';
        const hasBusinessName = userBusinessName !== '';
        const userBusinessAddress = VV.data.user.business_address || '';
        const hasBusinessAddress = userBusinessAddress !== '';


        let overlay = document.getElementById('product-form-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'product-form-overlay';
            overlay.className = 'modal-overlay';
            document.body.appendChild(overlay);
        }

        overlay.innerHTML = `
            <div class="modal-form">
                <h3><i class="fas fa-${isEdit ? 'edit' : 'plus'}"></i> ${isEdit ? 'Editar' : 'Nuevo'} Producto</h3>
                ${!hasBusinessName ? '<p style="background: #fef3c7; padding: 1rem; border-radius: 8px; color: #92400e; margin-bottom: 1rem;"><i class="fas fa-info-circle"></i> <strong>Importante:</strong> El nombre del negocio solo se puede configurar una vez y será usado en todos tus productos.</p>' : ''}
                <form id="product-form">
                    <div class="form-group">
                        <label>Nombre del producto *</label>
                        <input type="text" id="product-name" value="${product?.product || ''}" 
                               list="product-suggestions" 
                               autocomplete="off"
                               placeholder="Ej: Pan, Leche, Tomate..."
                               required>
                        <datalist id="product-suggestions">
                            ${VV.marketplace.getProductSuggestions()}
                        </datalist>
                        <p style="font-size: 0.85rem; color: var(--gray-600); margin-top: 0.5rem;">
                            <i class="fas fa-lightbulb"></i> Escribe y verás sugerencias de productos existentes
                        </p>
                    </div>
                    <div class="form-group">
                            <label>Dirección del negocio *</label>
                            ${hasBusinessAddress ?
                `           <input type="text" id="product-business-address" value="${userBusinessAddress}" readonly style="background: var(--gray-100); cursor: not-allowed;" title="La dirección del negocio no se puede cambiar">` :
                `           <input type="text" id="product-business-address" value="${product?.business_address || ''}" required placeholder="Ej: Calle 123, Lomas de Tafí">`
                            }
                    </div>
                    <div class="form-group">
                        <label>📍 Ubicación en el mapa (opcional)</label>
                        <p style="font-size: 0.85rem; color: var(--gray-600); margin-bottom: 0.5rem;">
                            <i class="fas fa-info-circle"></i> Hacé clic en el mapa o arrastrá el marcador para indicar dónde está tu negocio. Útil si sos ambulante.
                        </p>
                        <div id="product-location-map" style="height: 250px; border-radius: 8px; border: 1px solid var(--gray-300);"></div>
                        <div style="display: flex; gap: 0.5rem; margin-top: 0.5rem;">
                            <button type="button" class="btn-secondary" onclick="VV.map.useMyLocation()" style="flex: 1; font-size: 0.85rem;">
                                <i class="fas fa-crosshairs"></i> Mi ubicación
                            </button>
                            <button type="button" class="btn-secondary" onclick="VV.map.clearProductLocation()" style="flex: 1; font-size: 0.85rem;">
                                <i class="fas fa-times"></i> Quitar
                            </button>
                        </div>
                        <p id="product-location-text" style="font-size: 0.85rem; color: var(--gray-600); margin-top: 0.5rem;"></p>
                    </div>

                    <div class="form-row">
                        <div class="form-group">
                            <label>Categoría *</label>
                            <select id="product-category" required>
                                <option value="">Seleccionar</option>
                                <option value="Verdulería" ${product?.category === 'Verdulería' ? 'selected' : ''}>Verdulería</option>
                                <option value="Panadería" ${product?.category === 'Panadería' ? 'selected' : ''}>Panadería</option>
                                <option value="Carnicería" ${product?.category === 'Carnicería' ? 'selected' : ''}>Carnicería</option>
                                <option value="Almacén" ${product?.category === 'Almacén' ? 'selected' : ''}>Almacén</option>
                                <option value="Otros" ${product?.category === 'Otros' ? 'selected' : ''}>Otros</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Nombre del negocio *</label>
                            ${hasBusinessName ?
                `<input type="text" id="product-business" value="${userBusinessName}" readonly style="background: var(--gray-100); cursor: not-allowed;" title="El nombre del negocio no se puede cambiar">` :
                `<input type="text" id="product-business" value="${product?.business || ''}" required placeholder="Ej: Verdulería Don José">`
            }
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label>Precio *</label>
                            <input type="number" id="product-price" value="${product?.price || ''}" min="0" step="0.01" required>
                        </div>
                        <div class="form-group">
                            <label>Unidad *</label>
                            <select id="product-unit" required>
                                <option value="">Seleccionar</option>
                                <option value="kg" ${product?.unit === 'kg' ? 'selected' : ''}>Kilogramo</option>
                                <option value="unidad" ${product?.unit === 'unidad' ? 'selected' : ''}>Unidad</option>
                                <option value="litro" ${product?.unit === 'litro' ? 'selected' : ''}>Litro</option>
                                <option value="docena" ${product?.unit === 'docena' ? 'selected' : ''}>Docena</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-group">
                        <label>Calidad *</label>
                        <select id="product-quality" required>
                            <option value="">Seleccionar</option>
                            <option value="Excelente" ${product?.quality === 'Excelente' ? 'selected' : ''}>Excelente</option>
                            <option value="Muy Buena" ${product?.quality === 'Muy Buena' ? 'selected' : ''}>Muy Buena</option>
                            <option value="Buena" ${product?.quality === 'Buena' ? 'selected' : ''}>Buena</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Teléfono *</label>
                        <input type="tel" id="product-contact" value="${product?.contact || VV.data.user?.phone || ''}" required>
                    </div>
		    <div class="form-group">
                        <label>Imagen del producto</label>
                        <input type="file" id="product-image" accept="image/*">
                        <p style="font-size: 0.85rem; color: var(--gray-600); margin-top: 0.5rem;">
                            <i class="fas fa-info-circle"></i> Subí una foto del producto (opcional)
                        </p>
                        ${product?.image_url ? `<div style="margin-top:0.5rem;"><img src="${product.image_url}" style="width:80px;height:80px;object-fit:cover;border-radius:8px;border:2px solid var(--gray-200);"></div><p style="font-size:0.8rem;color:var(--success-green);margin-top:0.25rem;"><i class="fas fa-check"></i> Imagen actual cargada</p>` : ''}
                    </div>

                    <div class="form-group">
                        <label>Descripción</label>
                        <textarea id="product-description" rows="3">${product?.description || ''}</textarea>
                    </div>
                    <div class="form-group">
                        <label>
                            <input type="checkbox" id="product-featured" disabled style="opacity:0.5;cursor:not-allowed;">
 
                            Producto destacado
                        </label>
                    </div>
                    <div style="background: #e0f2fe; padding: 1rem; border-radius: 8px; margin-top: 1rem;">
                        <p style="margin: 0; font-size: 0.85rem; color: #075985;">
                            <i class="fas fa-info-circle"></i> <strong>Todos los productos son reservables por defecto.</strong><br>
                            Los clientes podrán reservar cualquier producto antes de retirarlo.
                        </p>
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn-cancel" onclick="VV.marketplace.closeForm()">Cancelar</button>
                        <button type="submit" class="btn-save">
                            <i class="fas fa-save"></i> ${isEdit ? 'Actualizar' : 'Guardar'}
                        </button>
                    </div>
                </form>
            </div>
        `;

               overlay.classList.add('active');
       
        // Inicializar mapa selector de ubicación
        setTimeout(() => {
            VV.map.initProductLocationMap(product?.location);
        }, 100);


        document.getElementById('product-form').onsubmit = (e) => {
            e.preventDefault();
            VV.marketplace.saveProduct(product);
        };

        overlay.onclick = (e) => {
            if (e.target === overlay) VV.marketplace.closeForm();
        };
    },

    // Cerrar formulario
    closeForm() {
        const overlay = document.getElementById('product-form-overlay');
        if (overlay) overlay.classList.remove('active');
    },

    // Comprimir imagen antes de subir
    compressImage(file, maxWidth, quality) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = function(e) {
                const img = new Image();
                img.onload = function() {
                    let width = img.width;
                    let height = img.height;
                    if (width > maxWidth) {
                        height = Math.round((height * maxWidth) / width);
                        width = maxWidth;
                    }
                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);
                    canvas.toBlob(function(blob) {
                        resolve(blob);
                    }, 'image/jpeg', quality);
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    },

        // Guardar producto (MIGRADO A SUPABASE)
    async saveProduct(existingProduct) {
        const formData = {
            product: document.getElementById('product-name').value.trim(),
            category: document.getElementById('product-category').value,
            business: document.getElementById('product-business').value.trim(),
            business_address: document.getElementById('product-business-address').value.trim(),
            price: parseFloat(document.getElementById('product-price').value),
            unit: document.getElementById('product-unit').value,
            quality: document.getElementById('product-quality').value,
            contact: document.getElementById('product-contact').value.trim(),
            description: document.getElementById('product-description').value.trim(),
            //featured: document.getElementById('product-featured').checked
	    featured: false,
            location: VV.map.getProductLocation(),
            is_geolocated: !!VV.map.getProductLocation()

        };


        if (!formData.product || !formData.category || !formData.business || !formData.price || !formData.unit || !formData.quality || !formData.contact) {
            alert('Completa todos los campos obligatorios');
            return;
        }

        try {
            // Guardar nombre del negocio en el perfil del usuario (solo la primera vez)
            const userUpdate = {};
            if (!VV.data.user.business_name) {
                userUpdate.business_name = formData.business;
            }
            if (!VV.data.user.business_address) {
                userUpdate.business_address = formData.business_address;
            }
            userUpdate.location = formData.location;

            if (Object.keys(userUpdate).length > 0) {
                const { error: userError } = await supabase
                    .from('users')
                    .update(userUpdate)
                    .eq('id', VV.data.user.id);

                if (userError) throw userError;
                VV.data.user.business_name = userUpdate.business_name || VV.data.user.business_name;
                VV.data.user.business_address = userUpdate.business_address || VV.data.user.business_address;
                VV.data.user.location = userUpdate.location;

            }

                   // Subir imagen si se seleccionó una
            const imageFile = document.getElementById('product-image')?.files[0];
            let imageUrl = existingProduct?.image_url || null;

            if (imageFile) {
                // Comprimir imagen automáticamente (máx 1080px, calidad 0.7)
                const compressedBlob = await this.compressImage(imageFile, 1080, 0.7);
                const compressedFile = new File([compressedBlob], 'product.jpg', { type: 'image/jpeg' });

                const fileName = `products/${VV.data.user.id}_${Date.now()}.jpg`;

                const { error: uploadError } = await supabase.storage
                    .from('product-photos')
                    .upload(fileName, compressedFile);

                if (uploadError) throw uploadError;

                const { data: urlData } = supabase.storage
                    .from('product-photos')
                    .getPublicUrl(fileName);

                imageUrl = urlData.publicUrl;
            }


            if (existingProduct) {
                // Actualizar producto existente
                const { error } = await supabase
                    .from('products')
                    .update({
                        product: formData.product,
                        category: formData.category,
                        business: formData.business,
                        business_address: formData.business_address,
                        price: formData.price,
                        unit: formData.unit,
                        quality: formData.quality,
                        contact: formData.contact,
                        description: formData.description,
                        featured: formData.featured,
                        image_url: imageUrl,
                        location: formData.location,
                        is_geolocated: formData.is_geolocated
                    })
                    .eq('id', existingProduct.id);


                if (error) throw error;

                const index = VV.data.products.findIndex(p => p.id === existingProduct.id);
                VV.data.products[index] = { ...existingProduct, ...formData, image_url: imageUrl };
            } else {
                // Crear nuevo producto
                const { data, error } = await supabase
                    .from('products')
                    .insert({
                        seller_id: VV.data.user.id,
                        seller_name: VV.data.user.name,
                        seller_avatar: VV.avatars.getUserAvatar(VV.data.user.id).emoji,
                        seller_number: VV.data.user.unique_number,
                        neighborhood: VV.data.neighborhood,
                        product: formData.product,
                        category: formData.category,
                        business: formData.business,
                        business_address: formData.business_address,
                        price: formData.price,
                        unit: formData.unit,
                        quality: formData.quality,
                        contact: formData.contact,
                        description: formData.description,
                        featured: formData.featured,
                        image_url: imageUrl,
                        location: formData.location,
                        is_geolocated: formData.is_geolocated
                    })
                    .select()
                    .single();


                if (error) throw error;

                VV.data.products.push(data);
            }

            VV.marketplace.closeForm();
            await VV.data.loadFromSupabase();
            VV.marketplace.load();
            VV.marketplace.loadShopping();
            VV.utils.showSuccess(existingProduct ? 'Producto actualizado' : 'Producto publicado');

        } catch (error) {
            console.error('Error guardando producto:', error);
            alert('Error al guardar el producto: ' + error.message);
        }
    },


    // Eliminar producto (MIGRADO A SUPABASE)
    async deleteProduct(productId) {
        const product = VV.data.products.find(p => p.id === productId);
        if (!product) return;

        const isOwner = product.seller_id === VV.data.user.id;
        const canModerate = VV.utils.canModerate();

        if (!isOwner && !canModerate) {
            alert('No tienes permisos para eliminar este producto');
            return;
        }

        if (!confirm('¿Eliminar este producto?')) return;

        try {
            // Eliminar de Supabase
            const { error } = await supabase
                .from('products')
                .delete()
                .eq('id', productId);

            if (error) throw error;

            // Eliminar de memoria
            VV.data.products = VV.data.products.filter(p => p.id !== productId);

            // Registrar acción de moderador si aplica
            if (canModerate && !isOwner) {
                VV.utils.logModeratorAction('ELIMINAR_PRODUCTO', {
                    productId: productId,
                    productName: product.product,
                    sellerName: product.seller_name
                });
            }

            VV.marketplace.load();
            VV.marketplace.loadShopping();
            VV.utils.showSuccess('Producto eliminado');

        } catch (error) {
            console.error('Error eliminando producto:', error);
            alert('Error al eliminar el producto: ' + error.message);
        }
    },

    // Agregar al carrito
    addToCart(productId) {
        const product = VV.data.products.find(p => p.id === productId);
        if (!product) return;

        // Obtener cantidad del input
        const qtyInput = document.getElementById(`qty-${productId}`);
        const quantity = qtyInput ? parseFloat(qtyInput.value) : 1;

        if (quantity <= 0) {
            alert('La cantidad debe ser mayor a 0');
            return;
        }

        const existing = VV.data.cart.find(item => item.productId === productId);
        if (existing) {
            existing.quantity += quantity;
        } else {
            VV.data.cart.push({
                productId: productId,
                product: product,
                quantity: quantity
            });
        }

        VV.marketplace.updateCart();
        VV.utils.showSuccess(`${quantity} ${product.unit} agregado a la agenda`);
    },

    // Obtener sugerencias de productos existentes
    getProductSuggestions() {
        // Obtener nombres únicos de productos en el barrio actual
        const currentNeighborhood = VV.data.user?.current_neighborhood || VV.data.user?.neighborhood;

        const uniqueProducts = [...new Set(
            VV.data.products
                .filter(p => isSameNeighborhood(p.neighborhood, currentNeighborhood) && p.product)
                .map(p => p.product.trim())
        )].sort();

        return uniqueProducts.map(name => `<option value="${name}">`).join('');
    },

    // Comparar precios de productos similares
    compareProduct(productName) {
        const currentNeighborhood = VV.data.user.current_neighborhood || VV.data.user.neighborhood;

        console.log('🔍 Comparando producto:', productName);
        console.log('📍 Barrio actual:', currentNeighborhood);
        console.log('📦 Total productos:', VV.data.products.length);

        // Filtrar productos similares (mismo nombre, mismo barrio)
        let similarProducts = VV.data.products.filter(p => {
            const matchName = p.product && p.product.toLowerCase().trim() === productName.toLowerCase().trim();
            const matchNeighborhood = isSameNeighborhood(p.neighborhood, currentNeighborhood);

            console.log(`  - ${p.product} (${p.neighborhood}) por ${p.seller_name || p.sellerName} (${p.business}): nombre=${matchName}, barrio=${matchNeighborhood}`);

            return matchName && matchNeighborhood;
        });

        console.log('✅ Productos encontrados (antes de filtrar duplicados):', similarProducts.length);

        // Eliminar duplicados por seller + business (mantener el más reciente)
        const uniqueProducts = [];
        const seen = new Set();

        similarProducts.forEach(p => {
            const key = `${p.sellerId}-${p.business}`;
            if (!seen.has(key)) {
                seen.add(key);
                uniqueProducts.push(p);
            } else {
                console.log(`⚠️ Producto duplicado ignorado: ${p.sellerName} (${p.business})`);
            }
        });

        similarProducts = uniqueProducts;
        console.log('✅ Productos únicos:', similarProducts.length);

        if (similarProducts.length === 0) {
            alert(`No hay otros vendedores de "${productName}" en ${currentNeighborhood} para comparar`);
            return;
        }

        if (similarProducts.length === 1) {
            alert(`Solo hay 1 vendedor de "${productName}" en ${currentNeighborhood}`);
            return;
        }

        // Ordenar por precio
        similarProducts.sort((a, b) => a.price - b.price);

        let overlay = document.getElementById('compare-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'compare-overlay';
            overlay.className = 'modal-overlay';
            document.body.appendChild(overlay);
        }

        overlay.innerHTML = `
            <div class="modal-form" style="max-width: 900px;">
                <h3><i class="fas fa-balance-scale"></i> Comparar Precios: ${productName}</h3>
                <p style="color: var(--gray-600); margin-bottom: 1rem;">Encontrados ${similarProducts.length} vendedores en tu barrio</p>
                
                <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse; background: white;">
                        <thead>
                            <tr style="background: var(--gray-100); border-bottom: 2px solid var(--gray-300);">
                                <th style="padding: 0.75rem; text-align: left;">Vendedor</th>
                                <th style="padding: 0.75rem; text-align: left;">Negocio</th>
                                <th style="padding: 0.75rem; text-align: center;">Precio</th>
                                <th style="padding: 0.75rem; text-align: center;">Unidad</th>
                                <th style="padding: 0.75rem; text-align: center;">Calidad</th>
                                <th style="padding: 0.75rem; text-align: center;">Contacto</th>
                                <th style="padding: 0.75rem; text-align: center;">Acci\u00f3n</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${similarProducts.map((p, index) => `
                                <tr style="border-bottom: 1px solid var(--gray-200); ${index === 0 ? 'background: #f0fdf4;' : ''}">
                                    <td style="padding: 0.75rem;">${p.sellerName}</td>
                                    <td style="padding: 0.75rem;">${p.business}</td>
                                    <td style="padding: 0.75rem; text-align: center; font-weight: bold; color: ${index === 0 ? 'var(--success-green)' : 'inherit'};">
                                        $${p.price}
                                        ${index === 0 ? '<br><span style="font-size: 0.75rem; color: var(--success-green);">M\u00c1S BARATO</span>' : ''}
                                    </td>
                                    <td style="padding: 0.75rem; text-align: center;">${p.unit}</td>
                                    <td style="padding: 0.75rem; text-align: center;">
                                        <span class="badge quality-${p.quality.toLowerCase().replace(' ', '-')}">${p.quality}</span>
                                    </td>
                                    <td style="padding: 0.75rem; text-align: center; font-size: 0.85rem;">${p.contact}</td>
                                    <td style="padding: 0.75rem; text-align: center;">
                                        <input type="number" id="compare-qty-${p.id}" min="0.01" step="0.01" value="1" style="width: 60px; padding: 0.25rem; border: 1px solid var(--gray-300); border-radius: 4px; margin-bottom: 0.25rem;">
                                        <button class="btn-primary" onclick="VV.marketplace.selectFromComparisonWithQty('${p.id}')" style="padding: 0.5rem 1rem; font-size: 0.85rem; width: 100%;">
                                            <i class="fas fa-check"></i> Elegir
                                        </button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
                
                <div style="margin-top: 1.5rem; text-align: right;">
                    <button class="btn-cancel" onclick="document.getElementById('compare-overlay').classList.remove('active')">Cerrar</button>
                </div>
            </div>
        `;

        overlay.classList.add('active');

        overlay.onclick = (e) => {
            if (e.target === overlay) overlay.classList.remove('active');
        };
    },

    // ========== PRECIOS COLABORATIVOS ========== //

    showCollabPriceForm(productId, productName) {
        let overlay = document.getElementById('collab-price-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'collab-price-overlay';
            overlay.className = 'modal-overlay';
            document.body.appendChild(overlay);
        }

        overlay.innerHTML = `
            <div class="modal-form" style="max-width: 400px;">
                <h3><i class="fas fa-search-dollar"></i> Precio Comunitario</h3>
                <p style="color: var(--gray-600); margin-bottom: 1rem; font-size: 0.9rem;">
                    ¿Viste este producto ("${productName}") más barato en otro lado? 
                    Compártelo con los vecinos para ayudarnos a ahorrar.
                </p>
                <form id="collab-price-form">
                    <div class="form-group">
                        <label>Precio que encontraste *</label>
                        <input type="number" id="collab-price-value" min="0" step="0.01" required placeholder="Ej: 1500">
                    </div>
                    <div class="form-group">
                        <label>¿En qué comercio/lugar? *</label>
                        <input type="text" id="collab-source" required placeholder="Ej: Supermercado del centro, Verdulería de la esquina">
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn-cancel" onclick="document.getElementById('collab-price-overlay').classList.remove('active')">Cancelar</button>
                        <button type="submit" class="btn-save">
                            <i class="fas fa-share"></i> Compartir
                        </button>
                    </div>
                </form>
            </div>
        `;
        overlay.classList.add('active');

        document.getElementById('collab-price-form').onsubmit = async (e) => {
            e.preventDefault();
            const price = parseFloat(document.getElementById('collab-price-value').value);
            const source = document.getElementById('collab-source').value.trim();

            try {
                const { error } = await supabase
                    .from('collaborative_prices')
                    .insert({
                        product_id: productId,
                        user_id: VV.data.user.id,
                        user_name: VV.data.user.name,
                        found_price: price,
                        source: source,
                        neighborhood: VV.data.neighborhood
                    });

                if (error) {
                    if (error.code === '42P01') {
                        throw new Error('La tabla collaborative_prices no existe en Supabase. El administrador debe crearla primero.');
                    }
                    throw error;
                }

                overlay.classList.remove('active');
                VV.utils.showSuccess('¡Gracias por tu aporte!');

                // Aplicar el cambio de inmediato en la UI sin recargar todo para la UX
                const containers = document.querySelectorAll(`[id^="collab-prices-"][id$="${productId}"]`);
                const html = `
                <div style="display: flex; align-items: center; justify-content: space-between;">
                    <div>
                        <span style="font-size: 0.75rem; color: var(--gray-600); font-weight: 600; text-transform: uppercase;">Mejor precio comunidad:</span>
                        <div style="color: var(--warning-orange); font-weight: 700;">$${price} <span style="font-size: 0.75rem; font-weight: normal; color: var(--gray-600);">en ${source}</span></div>
                    </div>
                </div>
            `;
                containers.forEach(c => {
                    c.innerHTML = html;
                    c.style.display = 'block';
                });

            } catch (error) {
                console.error('Error guardando precio:', error);
                alert('No se pudo guardar: ' + error.message);
            }
        };
    },

    async loadCollabPrices(products) {
        if (!products || products.length === 0) return;
        const productIds = products.map(p => p.id);

        try {
            const { data, error } = await supabase
                .from('collaborative_prices')
                .select('*')
                .in('product_id', productIds)
                .order('created_at', { ascending: false });

            if (error) {
                if (error.code === '42P01') return; // Tabla no existe
                throw error;
            }

            // Agrupar por producto
            const pricesByProduct = {};
            data.forEach(item => {
                if (!pricesByProduct[item.product_id]) pricesByProduct[item.product_id] = [];
                pricesByProduct[item.product_id].push(item);
            });

            // Actualizar DOM
            products.forEach(p => {
                const prices = pricesByProduct[p.id];
                const containers = document.querySelectorAll(`[id^="collab-prices-"][id$="${p.id}"]`);

                if (prices && prices.length > 0) {
                    // Ordenar por precio más bajo
                    prices.sort((a, b) => a.found_price - b.found_price);
                    const best = prices[0];

                    const html = `
                        <div style="display: flex; align-items: center; justify-content: space-between;">
                            <div>
                                <span style="font-size: 0.75rem; color: var(--gray-600); font-weight: 600; text-transform: uppercase;">Mejor precio comunidad:</span>
                                <div style="color: var(--warning-orange); font-weight: 700;">$${best.found_price} <span style="font-size: 0.75rem; font-weight: normal; color: var(--gray-600);">en ${best.source}</span></div>
                            </div>
                            ${prices.length > 1 ? `<div style="font-size: 0.7rem; color: var(--gray-500);">${prices.length} aportes</div>` : ''}
                        </div>
                    `;
                    containers.forEach(c => {
                        c.innerHTML = html;
                        c.style.display = 'block';
                    });
                }
            });

        } catch (e) {
            console.warn('No se pudieron cargar precios colaborativos:', e);
        }
    },

    // =========================================== //


    // Seleccionar producto desde comparación
    selectFromComparison(productId) {
        document.getElementById('compare-overlay').classList.remove('active');
        VV.marketplace.addToCart(productId);
    },

    // Seleccionar producto desde comparación con cantidad
    selectFromComparisonWithQty(productId) {
        const qtyInput = document.getElementById(`compare-qty-${productId}`);
        const quantity = parseFloat(qtyInput.value) || 1;

        document.getElementById('compare-overlay').classList.remove('active');

        // Agregar al carrito con cantidad específica
        const product = VV.data.products.find(p => p.id === productId);
        if (!product) return;

        const existingItem = VV.data.cart.find(item => item.productId === productId);

        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            VV.data.cart.push({
                productId: productId,
                product: product,
                quantity: quantity
            });
        }

        VV.marketplace.updateCart();
        VV.utils.showSuccess(`${quantity} ${product.unit} agregado(s) a tu agenda`);
    },

    // Actualizar carrito
    updateCart() {
        const cartItems = document.getElementById('cart-items');
        const cartTotal = document.getElementById('cart-total');
        const cartTotalTop = document.getElementById('cart-total-top');
        const cartCount = document.getElementById('cart-count');
        const cartBadge = document.getElementById('cart-badge');

        if (VV.data.cart.length === 0) {
            cartItems.innerHTML = '<p style="text-align: center; color: var(--gray-600); padding: 2rem;">Tu agenda está vacía</p>';
            cartTotal.textContent = '0.00';
            if (cartTotalTop) cartTotalTop.textContent = '0.00';
            cartCount.textContent = '0';
            cartBadge.style.display = 'none';
            return;
        }

        cartItems.innerHTML = VV.data.cart.map(item => `
            <div class="cart-item">
                <div class="cart-item-info">
                    <h4>${item.product.product}</h4>
                    <p>${item.product.sellerName}</p>
                    <p class="cart-item-price">$${item.product.price} / ${item.product.unit}</p>
                    <p style="font-size: 0.85rem; color: var(--gray-600); margin-top: 0.25rem;">
                        Subtotal: $${(item.product.price * item.quantity).toFixed(2)}
                    </p>
                </div>
                <div class="cart-item-controls">
                    <button onclick="VV.marketplace.updateQuantity('${item.productId}', ${item.quantity - 0.5})">-</button>
                    <span>${item.quantity}</span>
                    <button onclick="VV.marketplace.updateQuantity('${item.productId}', ${item.quantity + 0.5})">+</button>
                    <button class="remove-btn" onclick="VV.marketplace.removeFromCart('${item.productId}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div >
        `).join('');

        const total = VV.data.cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
        const totalItems = VV.data.cart.reduce((sum, item) => sum + item.quantity, 0);

        cartTotal.textContent = total.toFixed(2);
        if (cartTotalTop) cartTotalTop.textContent = total.toFixed(2);
        cartCount.textContent = totalItems;
        cartBadge.textContent = totalItems;
        cartBadge.style.display = 'block';
    },

    // Actualizar cantidad
    updateQuantity(productId, newQuantity) {
        if (newQuantity <= 0) {
            VV.marketplace.removeFromCart(productId);
            return;
        }

        const item = VV.data.cart.find(i => i.productId === productId);
        if (item) {
            item.quantity = newQuantity;
            VV.marketplace.updateCart();
        }
    },

    // Remover del carrito
    removeFromCart(productId) {
        VV.data.cart = VV.data.cart.filter(i => i.productId !== productId);
        VV.marketplace.updateCart();
    },

    // Solicitar destacar producto
    requestFeatured(productId) {
        const product = VV.data.products.find(p => p.id === productId);
        if (!product) return;

        if (product.seller_id !== VV.data.user.id) {
            alert('Solo puedes solicitar destacar tus propios productos');
            return;
        }

        // Mostrar modal para seleccionar duración
        let overlay = document.getElementById('featured-request-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'featured-request-overlay';
            overlay.className = 'modal-overlay';
            document.body.appendChild(overlay);
        }

        overlay.innerHTML = `
              <div class="modal-form" style="max-width: 500px;" >
                <h3><i class="fas fa-star"></i> Solicitar Producto Destacado</h3>
                <p style="color: var(--gray-600); margin-bottom: 1.5rem;">
                    Tu producto aparecerá en el carrusel de ofertas destacadas del barrio.
                </p>
                
                <div style="background: var(--gray-50); padding: 1rem; border-radius: 8px; margin-bottom: 1.5rem;">
                    <p style="margin: 0 0 0.5rem 0;"><strong>Producto:</strong> ${product.product}</p>
                    <p style="margin: 0;"><strong>Precio:</strong> $${product.price} / ${product.unit}</p>
                </div>
                
                <form id="featured-request-form">
                    <div class="form-group">
                        <label>Duración del destacado *</label>
                        <select id="featured-duration" required style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid var(--gray-300);">
                            <option value="7">7 días - Básico</option>
                            <option value="15">15 días - Estándar</option>
                            <option value="30">30 días - Premium</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label>Mensaje adicional (opcional)</label>
                        <textarea id="featured-message" rows="3" placeholder="Ej: Oferta especial, última unidad, etc." style="width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid var(--gray-300);"></textarea>
                    </div>
                    
                    <div style="background: var(--info-blue); color: white; padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
                        <p style="margin: 0; font-size: 0.9rem;">
                            <i class="fas fa-info-circle"></i> El administrador revisará tu solicitud y la activará si es aprobada.
                        </p>
                    </div>
                    
                    <div class="form-actions">
                        <button type="button" class="btn-cancel" onclick="VV.marketplace.closeFeaturedRequest()">Cancelar</button>
                        <button type="submit" class="btn-save">
                            <i class="fas fa-paper-plane"></i> Enviar Solicitud
                        </button>
                    </div>
                </form>
            </div>
                `;

        overlay.classList.add('active');

        document.getElementById('featured-request-form').onsubmit = (e) => {
            e.preventDefault();

            const duration = parseInt(document.getElementById('featured-duration').value);
            const message = document.getElementById('featured-message').value.trim();

            // Crear solicitud de destacado
            const request = {
                id: VV.utils.generateId(),
                productId: productId,
                productName: product.product,
                productPrice: product.price,
                productUnit: product.unit,
                productImage: product.image || null,
                userId: VV.data.user.id,
                userName: VV.data.user.name,
                userNumber: VV.data.user.unique_number,
                neighborhood: VV.data.neighborhood,
                duration: duration,
                message: message,
                status: 'pending',
                createdAt: new Date().toISOString()
            };

            // Guardar en localStorage
            const requests = JSON.parse(localStorage.getItem('featuredRequests') || '[]');
            requests.push(request);
            localStorage.setItem('featuredRequests', JSON.stringify(requests));

            VV.marketplace.closeFeaturedRequest();
            VV.utils.showSuccess('Solicitud enviada. El administrador la revisará pronto.');
        };

        overlay.onclick = (e) => {
            if (e.target === overlay) VV.marketplace.closeFeaturedRequest();
        };
    },

    closeFeaturedRequest() {
        const overlay = document.getElementById('featured-request-overlay');
        if (overlay) overlay.classList.remove('active');
    },

    // ========== NUEVAS FUNCIONES DE BÚSQUEDA Y COMPARACIÓN ==========

    // Búsqueda de productos
    searchProducts() {
        if (VV.avatars && Object.keys(VV.avatars.tierCache).length === 0 && !VV.avatars._cacheLoading) {
            VV.avatars._cacheLoading = true;
            VV.avatars.loadAvatarCache().finally(() => {
                VV.avatars._cacheLoading = false;
                VV.marketplace.searchProducts();
            });
            return;
        }

        const searchTerm = document.getElementById('product-search').value.trim();


        if (!searchTerm) {
            alert('Por favor escribe el nombre de un producto');
            return;
        }

        // Filtrar productos
        const currentNeighborhood = VV.data.user.current_neighborhood || VV.data.user.neighborhood;
        const results = VV.data.products.filter(p =>
            p.product.toLowerCase().includes(searchTerm.toLowerCase()) &&
            isSameNeighborhood(p.neighborhood, currentNeighborhood)
        );

        if (results.length === 0) {
            alert(`No se encontraron productos con "${searchTerm}" en tu barrio`);
            return;
        }

        // Mostrar resultados
        const container = document.getElementById('all-products');
        container.innerHTML = `
             <div style="grid-column: 1/-1; padding: 1rem; background: var(--gray-100); border-radius: 8px; margin-bottom: 1rem;" >
                <h3 style="margin: 0 0 0.5rem 0;">
                    <i class="fas fa-search"></i> Resultados para "${searchTerm}"
                </h3>
                <p style="margin: 0; color: var(--gray-600);">
                    Encontrados ${results.length} producto${results.length !== 1 ? 's' : ''}
                    <button onclick="VV.marketplace.loadShopping()" class="btn-secondary" style="margin-left: 1rem; padding: 0.5rem 1rem; font-size: 0.85rem;">
                        <i class="fas fa-times"></i> Ver todos
                    </button>
                </p>
            </div>
                ` + results.map(p => this.renderProductCard(p)).join('');

        // Scroll a resultados
        container.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },

    // Comparación rápida
    quickCompare() {
        const searchTerm = document.getElementById('compare-search').value.trim();
        if (!searchTerm) {
            alert('Por favor escribe el nombre de un producto para comparar');
            return;
        }

        // Llamar a la función de comparación existente
        this.compareProduct(searchTerm);
    },

    // Renderizar tarjeta de producto (helper)
        renderProductCard(p) {
        const sellerTier = VV.avatars.getUserTier(p.seller_id);
        const isVIP = sellerTier === 'vip';
        const tierConfig = VV.avatars.tierConfig[sellerTier];

        return `
                <div class="product-card" style="${isVIP ? 'border: 2px solid #f59e0b; box-shadow: 0 2px 12px rgba(245, 158, 11, 0.25); position: relative;' : ''}">
                ${isVIP ? `<div style="position: absolute; top: -8px; right: 12px; background: linear-gradient(135deg, #fbbf24, #f59e0b); color: white; font-size: 0.7rem; font-weight: 700; padding: 0.15rem 0.6rem; border-radius: 10px; box-shadow: 0 2px 6px rgba(0,0,0,0.2); z-index: 1;">💎 VIP</div>` : ''}
		${p.image_url ? `<img src="${p.image_url}" alt="${p.product}" style="width:100%;height:180px;object-fit:cover;border-radius:8px 8px 0 0;">` : ''}
                <div class="card-header">
                    <h3>${p.product}</h3>
                    ${p.featured ? '<span class="badge featured">⭐ Destacado</span>' : ''}
                    <span class="badge" style="background: linear-gradient(135deg, #3b82f6, #8b5cf6); color: white;">🔖 Reservable</span>
                    <span class="badge quality-${p.quality.toLowerCase().replace(' ', '-')}">${p.quality}</span>
                </div>
                <div style="display: flex; align-items: center; gap: 0.5rem; margin: 0.5rem 0;">
                    <div style="flex-shrink: 0;">${VV.avatars.getAvatarWithFrame(p.seller_id, 36)}</div>
                    <div>
                        <p style="margin: 0; font-size: 0.85rem;"><strong style="${isVIP ? 'color: #d97706;' : ''}">${p.seller_name} #${p.seller_number}</strong></p>
                        <span style="font-size: 0.7rem; background: ${tierConfig.gradient}; color: white; padding: 0.1rem 0.35rem; border-radius: 6px;">${tierConfig.badge} ${tierConfig.label}</span>
                    </div>
                </div>
                <p><strong>Negocio:</strong> ${p.business}</p>
                <p><strong>Precio:</strong> <span style="font-size: 1.5rem; color: var(--success-green); font-weight: bold;">$${p.price}</span> / ${p.unit}</p>
                <p><strong>Contacto:</strong> ${p.contact}</p>
                <button onclick="VV.map.showBusinessLocationById('${p.id}')" style="width: 100%; margin-top: 0.5rem; padding: 0.5rem; background: linear-gradient(135deg, #10b981, #059669); color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 0.85rem;">
                    <i class="fas fa-map-marker-alt"></i> Ver ubicación en el mapa
                </button>
                ${p.description ? `<p style="color: var(--gray-600); font-size: 0.9rem;">${sanitizeText(p.description)}</p>` : ''}
                ${p.seller_id !== VV.data.user.id ? `
                <button class="btn-primary" onclick="event.stopPropagation(); VV.chat.consultar('${p.id}', '${p.seller_id}')" style="width: 100%; margin-top: 0.5rem;">
                    <i class="fas fa-comment"></i> Consultar al vendedor
                </button>
                ` : ''}
                <button class="btn-primary" onclick="VV.reservations.create('${p.id}')" style="width: 100%; margin-top: 0.5rem; background: linear-gradient(135deg, var(--primary-blue), var(--primary-purple));">
                    <i class="fas fa-calendar-check"></i> Reservar
                </button>

                <div style="display: flex; gap: 0.5rem; margin-top: 0.5rem;">
                    <button class="btn-secondary" onclick="VV.marketplace.addToCart('${p.id}')" style="flex: 1; font-size: 0.85rem;">
                        <i class="fas fa-plus"></i> Agenda
                    </button>
                    <button class="btn-secondary" onclick="VV.marketplace.compareProduct('${p.product}')" style="flex: 1; font-size: 0.85rem;">
                        <i class="fas fa-balance-scale"></i> Comparar
                    </button>
                </div>
            </div>
                `;
    },


    // Cargar productos populares
    loadPopularProducts() {
        const currentNeighborhood = VV.data.user.current_neighborhood || VV.data.user.neighborhood;

        // Contar productos por nombre
        const productCount = {};
        VV.data.products
            .filter(p => isSameNeighborhood(p.neighborhood, currentNeighborhood))
            .forEach(p => {
                const name = p.product.toLowerCase();
                productCount[name] = (productCount[name] || 0) + 1;
            });

        // Obtener top 6 más comunes
        const popular = Object.entries(productCount)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6)
            .map(([name]) => name);

        // Si no hay suficientes, agregar productos comunes por defecto
        const defaults = ['coca cola', 'pan', 'leche', 'arroz', 'huevos', 'azúcar'];
        const combined = [...new Set([...popular, ...defaults])].slice(0, 6);

        // Renderizar botones
        const container = document.getElementById('popular-products-list');
        container.innerHTML = combined.map(product => `
                <button onclick="document.getElementById('compare-search').value='${product}'; VV.marketplace.quickCompare();"
            style="padding: 0.5rem 1rem; background: var(--gray-100); border: 1px solid var(--gray-300); border-radius: 20px; cursor: pointer; font-size: 0.85rem; transition: all 0.2s;"
            onmouseover="this.style.background='var(--primary-blue)'; this.style.color='white'; this.style.borderColor='var(--primary-blue)';"
            onmouseout="this.style.background='var(--gray-100)'; this.style.color='inherit'; this.style.borderColor='var(--gray-300)';" >
                ${product.charAt(0).toUpperCase() + product.slice(1)}
            </button>
                `).join('');
    }
};

// Toggle carrito global
window.toggleCart = function () {
    document.getElementById('shopping-cart').classList.toggle('active');
};

console.log('✅ Módulo MARKETPLACE cargado');
