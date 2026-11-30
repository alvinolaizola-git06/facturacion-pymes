/* ==========================================================================
   Ávila Factura · Lógica compartida de las 3 pantallas (HTML + CSS + JS puro)
   Almacenamiento local, cálculo exacto IVA/IGTF/multimoneda y Libro de Ventas
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'avila-factura-sprint1-v1';

  const DEFAULT_STATE = {
    settings: {
      name: 'Comercializadora Ávila Norte, C.A.',
      rif: 'J-41290874-3',
      address: 'Av. Francisco de Miranda, Torre Parque Cristal, Caracas',
      phone: '+58 212-285-4410',
      email: 'administracion@avilanorte.ve',
      prefix: 'FAC-',
      pad: 6,
      nextNumber: 6,
      controlPrefix: '00-',
      nextControl: 6,
      ivaDefault: 16,
      igtfRate: 3,
      defaultRate: 64.5,
      terms: 'Pago a 15 días continuos. Transferencia o divisas.',
    },
    clients: [
      {
        id: 'cl-1',
        name: 'Inversiones Monte Sacro, C.A.',
        rif: 'J-30981245-1',
        address: 'Urb. Las Mercedes, Calle París, Caracas',
        email: 'compras@montesacro.com.ve',
        phone: '+58 414-321-9901',
      },
      {
        id: 'cl-2',
        name: 'Clínica Integral San Bernardino, C.A.',
        rif: 'J-00245189-8',
        address: 'Av. Panteón, San Bernardino, Caracas',
        email: 'facturacion@clinicasb.ve',
        phone: '+58 212-551-2080',
      },
      {
        id: 'cl-3',
        name: 'Bodegón y Delicateses Chacao, C.A.',
        rif: 'J-50112940-6',
        address: 'Calle Uslar con Av. Mohedano, Chacao',
        email: 'admin@bodegonchacao.ve',
        phone: '+58 412-908-1144',
      },
      {
        id: 'cl-4',
        name: 'Distribuidora Andina de Alimentos, C.A.',
        rif: 'J-40556120-2',
        address: 'Zona Industrial La Quizanda, Valencia',
        email: 'cuentasporpagar@andina.ve',
        phone: '+58 241-832-7700',
      },
    ],
    invoices: [
      {
        id: 'inv-1',
        number: 'FAC-000001',
        control: '00-000001',
        status: 'pagada',
        clientId: 'cl-1',
        date: '2026-09-14',
        due: '2026-09-29',
        currency: 'USD',
        rate: 62.8,
        disc: 0,
        igtfOn: true,
        igtfRate: 3,
        notes: 'Pagada por transferencia internacional.',
        lines: [
          { desc: 'Implementación de catálogo digital B2B', qty: 1, price: 620, iva: 16 },
          { desc: 'Capacitación operativa al personal (horas)', qty: 4, price: 35, iva: 16 },
        ],
      },
      {
        id: 'inv-2',
        number: 'FAC-000002',
        control: '00-000002',
        status: 'pagada',
        clientId: 'cl-2',
        date: '2026-10-18',
        due: '2026-11-02',
        currency: 'USD',
        rate: 63.4,
        disc: 5,
        igtfOn: false,
        igtfRate: 3,
        notes: 'Insumos médicos sujetos a alícuota reducida y exenta.',
        lines: [
          { desc: 'Mantenimiento preventivo de servidor clínico', qty: 1, price: 420, iva: 8 },
          { desc: 'Guía impresa de protocolos sanitarios (exento)', qty: 10, price: 18, iva: 0 },
        ],
      },
      {
        id: 'inv-3',
        number: 'FAC-000003',
        control: '00-000003',
        status: 'emitida',
        clientId: 'cl-3',
        date: '2026-11-05',
        due: '2026-11-18',
        currency: 'USD',
        rate: 64.5,
        disc: 0,
        igtfOn: true,
        igtfRate: 3,
        notes: 'Pendiente de conciliación bancaria (vencida).',
        lines: [
          { desc: 'Licencia trimestral punto de caja y etiquetado', qty: 2, price: 190, iva: 16 },
          { desc: 'Rollos térmicos 80mm (caja x 24 unidades)', qty: 3, price: 48, iva: 16 },
        ],
      },
      {
        id: 'inv-4',
        number: 'FAC-000004',
        control: '00-000004',
        status: 'emitida',
        clientId: 'cl-4',
        date: '2026-11-24',
        due: '2026-12-09',
        currency: 'USD',
        rate: 64.5,
        disc: 0,
        igtfOn: true,
        igtfRate: 3,
        notes: 'Pago a 15 días continuos.',
        lines: [
          { desc: 'Auditoría de inventario en almacén central', qty: 1, price: 540, iva: 16 },
          { desc: 'Transporte refrigerado (servicio reducido)', qty: 2, price: 95, iva: 8 },
        ],
      },
      {
        id: 'inv-5',
        number: null,
        control: null,
        status: 'borrador',
        clientId: 'cl-1',
        date: '2026-11-29',
        due: '2026-12-14',
        currency: 'VES',
        rate: 64.5,
        disc: 0,
        igtfOn: false,
        igtfRate: 3,
        notes: 'Borrador pendiente de confirmar cantidades.',
        lines: [{ desc: 'Soporte mensual prioritario diciembre', qty: 1, price: 14500, iva: 16 }],
      },
    ],
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.invoices) && Array.isArray(parsed.clients)) {
          return parsed;
        }
      }
    } catch (_err) {
      // fallback to memory state
    }
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // ignore quota errors
    }
  }

  function esc(val) {
    return String(val ?? '').replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function fmt(num) {
    const n = Math.round((Number(num) || 0) * 100) / 100;
    const parts = Math.abs(n).toFixed(2).split('.');
    const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (n < 0 ? '-' : '') + intPart + ',' + parts[1];
  }

  function money(num, currency) {
    return (currency === 'VES' ? 'Bs. ' : 'US$ ') + fmt(num);
  }

  function fdate(iso) {
    if (!iso) return '—';
    const p = iso.split('-');
    return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso;
  }

  function todayIso() {
    return '2026-11-29';
  }

  function effectiveStatus(inv) {
    if (inv.status === 'emitida' && inv.due && inv.due < todayIso()) {
      return 'vencida';
    }
    return inv.status;
  }

  function statusBadge(st) {
    const map = {
      borrador: { icon: '◌', label: 'Borrador' },
      emitida: { icon: '●', label: 'Emitida' },
      vencida: { icon: '▲', label: 'Vencida' },
      pagada: { icon: '✓', label: 'Pagada' },
      anulada: { icon: '✕', label: 'Anulada' },
    };
    const item = map[st] || { icon: '•', label: st };
    return '<span class="status-pill st-' + esc(st) + '"><span aria-hidden="true">' + item.icon + '</span> ' + item.label + '</span>';
  }

  function clientOf(inv) {
    return (
      state.clients.find(function (c) {
        return c.id === inv.clientId;
      }) ||
      inv.clientSnap || { name: 'Cliente sin asignar', rif: '—', address: '' }
    );
  }

  function initials(name) {
    return String(name || '?')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(function (w) {
        return w[0] || '';
      })
      .join('')
      .toUpperCase();
  }

  // Cálculo fiscal exacto redondeado a centavos
  function calcInvoice(inv) {
    const discFactor = 1 - Math.min(100, Math.max(0, Number(inv.disc) || 0)) / 100;
    let grossCents = 0;
    let baseCents = 0;
    let exemptCents = 0;
    let ivaCents = 0;
    const ivaBreakdown = {};

    for (const line of inv.lines || []) {
      const qty = Number(line.qty) || 0;
      const price = Number(line.price) || 0;
      const lineGross = Math.round(qty * price * 100);
      grossCents += lineGross;
      const afterDisc = Math.round(lineGross * discFactor);
      const rate = Number(line.iva) || 0;
      if (rate > 0) {
        baseCents += afterDisc;
        const tax = Math.round((afterDisc * rate) / 100);
        ivaCents += tax;
        ivaBreakdown[rate] = (ivaBreakdown[rate] || 0) + tax;
      } else {
        exemptCents += afterDisc;
      }
    }

    const subtotalAfterDisc = baseCents + exemptCents;
    const discountCents = grossCents - subtotalAfterDisc;
    const totalBeforeIgtf = subtotalAfterDisc + ivaCents;
    const igtfRate = Number(inv.igtfRate ?? state.settings.igtfRate) || 3;
    const igtfCents = inv.igtfOn ? Math.round((totalBeforeIgtf * igtfRate) / 100) : 0;
    const payableCents = totalBeforeIgtf + igtfCents;

    const breakdownFormatted = {};
    Object.keys(ivaBreakdown).forEach(function (r) {
      breakdownFormatted[r] = ivaBreakdown[r] / 100;
    });

    return {
      gross: grossCents / 100,
      disc: discountCents / 100,
      base: baseCents / 100,
      exento: exemptCents / 100,
      iva: ivaCents / 100,
      br: breakdownFormatted,
      igtfRate: igtfRate,
      igtf: igtfCents / 100,
      pagar: payableCents / 100,
    };
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
      el.hidden = true;
    }, 3000);
  }

  function paperMarkup(inv) {
    const s = state.settings;
    const cl = clientOf(inv);
    const c = calcInvoice(inv);
    const linesHtml = (inv.lines || [])
      .filter(function (l) {
        return l.desc || l.price;
      })
      .map(function (l) {
        const lineAmt = (Number(l.qty) || 0) * (Number(l.price) || 0);
        return (
          '<tr>' +
          '<td>' + esc(l.desc || 'Concepto') + '</td>' +
          '<td class="r num">' + esc(l.qty) + '</td>' +
          '<td class="r num">' + fmt(l.price) + '</td>' +
          '<td class="r">' + (Number(l.iva) > 0 ? esc(l.iva) + '%' : 'Exento') + '</td>' +
          '<td class="r num">' + fmt(lineAmt) + '</td>' +
          '</tr>'
        );
      })
      .join('');

    const ivaRows = Object.keys(c.br)
      .map(function (r) {
        return '<div><span>IVA (' + esc(r) + '%)</span><span>' + money(c.br[r], inv.currency) + '</span></div>';
      })
      .join('');

    const bsEquiv =
      inv.currency === 'USD' && Number(inv.rate) > 0
        ? '<div><span>Equivalente (tasa Bs. ' + fmt(inv.rate) + ')</span><span>Bs. ' + fmt(c.pagar * Number(inv.rate)) + '</span></div>'
        : '';

    return (
      '<div class="paper-head">' +
      '<div class="paper-company">' +
      '<b>' + esc(s.name) + '</b><br>' +
      '<span>RIF: ' + esc(s.rif) + '</span><br>' +
      '<span>' + esc(s.address) + '</span><br>' +
      '<span>' + esc(s.phone) + ' · ' + esc(s.email) + '</span>' +
      '</div>' +
      '<div class="paper-doc">' +
      '<div class="doc-title">FACTURA</div>' +
      '<div>N.° <b>' + esc(inv.number || 'BORRADOR') + '</b></div>' +
      '<div>Control: <b>' + esc(inv.control || 'Pendiente') + '</b></div>' +
      '<div>Emisión: ' + fdate(inv.date) + '</div>' +
      '<div>Vence: ' + fdate(inv.due) + '</div>' +
      '</div>' +
      '</div>' +
      '<div class="paper-client">' +
      '<b>Cliente: ' + esc(cl.name) + '</b> · RIF: ' + esc(cl.rif || '—') + '<br>' +
      '<span>Domicilio: ' + esc(cl.address || 'No especificado') + '</span>' +
      '</div>' +
      '<table class="paper-table">' +
      '<thead><tr><th>Descripción</th><th class="r">Cant.</th><th class="r">Precio</th><th class="r">IVA</th><th class="r">Importe</th></tr></thead>' +
      '<tbody>' + (linesHtml || '<tr><td colspan="5">Agrega al menos un producto o servicio.</td></tr>') + '</tbody>' +
      '</table>' +
      '<div class="paper-totals">' +
      '<div><span>Subtotal bruto</span><span>' + money(c.gross, inv.currency) + '</span></div>' +
      (c.disc > 0 ? '<div><span>Descuento (' + esc(inv.disc) + '%)</span><span>-' + money(c.disc, inv.currency) + '</span></div>' : '') +
      '<div><span>Base imponible</span><span>' + money(c.base, inv.currency) + '</span></div>' +
      (c.exento > 0 ? '<div><span>Monto exento</span><span>' + money(c.exento, inv.currency) + '</span></div>' : '') +
      ivaRows +
      (inv.igtfOn ? '<div><span>IGTF (' + esc(c.igtfRate) + '% divisas)</span><span>' + money(c.igtf, inv.currency) + '</span></div>' : '') +
      '<div class="grand"><span>Total a pagar</span><span>' + money(c.pagar, inv.currency) + '</span></div>' +
      bsEquiv +
      '</div>' +
      (inv.notes ? '<p style="margin:14px 0 0;color:#4a5851;font-size:12px;">Notas: ' + esc(inv.notes) + '</p>' : '')
    );
  }

  // ========================================================================
  // Pantalla 1 · Inicio y Panel Ejecutivo (index.html)
  // ========================================================================
  function initHome() {
    const root = document.getElementById('home-dashboard');
    if (!root) return;

    const valid = state.invoices.filter(function (i) {
      return i.status !== 'borrador' && i.status !== 'anulada';
    });
    const pending = valid.filter(function (i) {
      return i.status === 'emitida';
    });
    const overdue = pending.filter(function (i) {
      return effectiveStatus(i) === 'vencida';
    });
    const paid = valid.filter(function (i) {
      return i.status === 'pagada';
    });

    const sumUsd = function (arr, pick) {
      return arr
        .filter(function (i) {
          return i.currency === 'USD';
        })
        .reduce(function (acc, i) {
          return acc + pick(calcInvoice(i));
        }, 0);
    };

    const receivableUsd = sumUsd(pending, function (c) {
      return c.pagar;
    });
    const collectedUsd = sumUsd(paid, function (c) {
      return c.pagar;
    });
    const totalIvaUsd = sumUsd(valid, function (c) {
      return c.iva;
    });
    const totalIgtfUsd = sumUsd(valid, function (c) {
      return c.igtf;
    });

    document.getElementById('kpi-receivable').textContent = money(receivableUsd, 'USD');
    document.getElementById('kpi-receivable-meta').textContent =
      pending.length + ' pendientes · ' + overdue.length + ' vencida(s) · Bs. ' + fmt(receivableUsd * state.settings.defaultRate);
    document.getElementById('kpi-collected').textContent = money(collectedUsd, 'USD');
    document.getElementById('kpi-collected-meta').textContent = paid.length + ' facturas cobradas';
    document.getElementById('kpi-iva').textContent = money(totalIvaUsd, 'USD');
    document.getElementById('kpi-igtf').textContent = money(totalIgtfUsd, 'USD');

    // Gráfico de barras accesible de 6 meses
    const months = [
      { key: '2026-06', label: 'Jun', total: 410 },
      { key: '2026-07', label: 'Jul', total: 580 },
      { key: '2026-08', label: 'Ago', total: 495 },
      { key: '2026-09', label: 'Sep', total: 0 },
      { key: '2026-10', label: 'Oct', total: 0 },
      { key: '2026-11', label: 'Nov', total: 0 },
    ];
    valid.forEach(function (inv) {
      if (inv.currency !== 'USD') return;
      const m = months.find(function (x) {
        return (inv.date || '').startsWith(x.key);
      });
      if (m) m.total += calcInvoice(inv).pagar;
    });
    const maxVal = Math.max.apply(
      null,
      months.map(function (m) {
        return m.total;
      }).concat([1]),
    );

    const chartEl = document.getElementById('spark-bars');
    const readoutEl = document.getElementById('spark-readout');
    chartEl.innerHTML = months
      .map(function (m, idx) {
        const h = Math.max(14, Math.round((m.total / maxVal) * 116));
        return (
          '<button type="button" class="spark-col ' +
          (idx === months.length - 1 ? 'active' : '') +
          '" data-idx="' +
          idx +
          '" aria-label="' +
          m.label +
          ': ' +
          money(m.total, 'USD') +
          '">' +
          '<span class="spark-bar" style="height:' +
          h +
          'px"></span>' +
          '<span class="spark-month">' +
          m.label +
          '</span>' +
          '</button>'
        );
      })
      .join('');

    function selectMonth(idx) {
      const m = months[idx];
      readoutEl.textContent = m.label + ' 2026 · ' + money(m.total, 'USD');
      chartEl.querySelectorAll('.spark-col').forEach(function (btn, i) {
        btn.classList.toggle('active', i === idx);
      });
    }
    selectMonth(months.length - 1);

    chartEl.addEventListener('mouseover', function (e) {
      const btn = e.target.closest('.spark-col');
      if (btn) selectMonth(Number(btn.dataset.idx));
    });
    chartEl.addEventListener('focusin', function (e) {
      const btn = e.target.closest('.spark-col');
      if (btn) selectMonth(Number(btn.dataset.idx));
    });

    // Facturas recientes
    const recentEl = document.getElementById('recent-list');
    recentEl.innerHTML = state.invoices
      .slice()
      .sort(function (a, b) {
        return (b.date || '').localeCompare(a.date || '');
      })
      .slice(0, 4)
      .map(function (inv) {
        const cl = clientOf(inv);
        const st = effectiveStatus(inv);
        const tot = calcInvoice(inv).pagar;
        return (
          '<a class="invoice-row" href="./detalle.html?id=' +
          encodeURIComponent(inv.id) +
          '">' +
          '<span class="avatar" aria-hidden="true">' +
          esc(initials(cl.name)) +
          '</span>' +
          '<span class="row-main"><b>' +
          esc(cl.name) +
          '</b><small>' +
          esc(inv.number || 'Borrador sin número') +
          ' · ' +
          fdate(inv.date) +
          '</small></span>' +
          statusBadge(st) +
          '<span class="row-amount">' +
          money(tot, inv.currency) +
          '</span>' +
          '<span class="chev-col" aria-hidden="true">›</span>' +
          '</a>'
        );
      })
      .join('');

    // Mini vista previa en el hero
    const samplePreview = document.getElementById('hero-invoice-preview');
    if (samplePreview && state.invoices[3]) {
      samplePreview.innerHTML = paperMarkup(state.invoices[3]);
    }
  }

  // ========================================================================
  // Pantalla 2 · Listado de Facturas y Clientes (listado.html)
  // ========================================================================
  function initListado() {
    const listContainer = document.getElementById('invoices-container');
    if (!listContainer) return;

    let currentFilter = 'todas';
    let currentQuery = '';

    function renderRows() {
      const filtered = state.invoices
        .slice()
        .sort(function (a, b) {
          return (b.date || '').localeCompare(a.date || '');
        })
        .filter(function (inv) {
          const st = effectiveStatus(inv);
          if (currentFilter !== 'todas' && st !== currentFilter) return false;
          if (!currentQuery) return true;
          const cl = clientOf(inv);
          const hay = ((inv.number || '') + ' ' + cl.name + ' ' + (cl.rif || '')).toLowerCase();
          return hay.includes(currentQuery);
        });

      document.getElementById('list-count').textContent =
        filtered.length + ' de ' + state.invoices.length + ' comprobantes';

      if (!filtered.length) {
        listContainer.innerHTML =
          '<div style="padding:40px 20px;text-align:center;color:#4a5851;">' +
          '<b>No se encontraron facturas con ese criterio</b><br>' +
          '<span>Prueba cambiando el estado o creando una nueva factura.</span></div>';
        return;
      }

      listContainer.innerHTML = filtered
        .map(function (inv) {
          const cl = clientOf(inv);
          const st = effectiveStatus(inv);
          const c = calcInvoice(inv);
          const sub =
            inv.currency === 'USD' && inv.rate > 0
              ? '<small>Bs. ' + fmt(c.pagar * inv.rate) + '</small>'
              : '';
          return (
            '<a class="invoice-row" href="./detalle.html?id=' +
            encodeURIComponent(inv.id) +
            '">' +
            '<span class="avatar" aria-hidden="true">' +
            esc(initials(cl.name)) +
            '</span>' +
            '<span class="row-main"><b>' +
            esc(cl.name) +
            '</b><small>' +
            esc(inv.number || 'Sin correlativo') +
            ' · RIF ' +
            esc(cl.rif || '—') +
            ' · Vence ' +
            fdate(inv.due) +
            '</small></span>' +
            statusBadge(st) +
            '<span class="row-amount">' +
            money(c.pagar, inv.currency) +
            sub +
            '</span>' +
            '<span class="chev-col" aria-hidden="true">›</span>' +
            '</a>'
          );
        })
        .join('');
    }

    function renderClients() {
      const grid = document.getElementById('clients-container');
      if (!grid) return;
      grid.innerHTML = state.clients
        .map(function (c) {
          return (
            '<article class="client-card">' +
            '<b>' +
            esc(c.name) +
            '</b>' +
            '<small>RIF: ' +
            esc(c.rif) +
            '</small>' +
            '<small>' +
            esc(c.address) +
            '</small>' +
            '<small>' +
            esc(c.email) +
            ' · ' +
            esc(c.phone) +
            '</small>' +
            '</article>'
          );
        })
        .join('');
    }

    document.querySelectorAll('.filter-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentFilter = btn.dataset.status;
        document.querySelectorAll('.filter-btn').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        renderRows();
      });
    });

    const searchInput = document.getElementById('search-invoices');
    searchInput.addEventListener('input', function () {
      currentQuery = searchInput.value.trim().toLowerCase();
      renderRows();
    });

    document.getElementById('btn-export-csv').addEventListener('click', function () {
      const header = [
        'Fecha',
        'Numero_Factura',
        'Numero_Control',
        'RIF_Cliente',
        'Razon_Social',
        'Estado',
        'Moneda',
        'Base_Imponible',
        'Exento',
        'IVA',
        'IGTF',
        'Total_Pagar',
      ];
      const rows = state.invoices
        .filter(function (i) {
          return i.status !== 'borrador';
        })
        .map(function (inv) {
          const cl = clientOf(inv);
          const c = calcInvoice(inv);
          return [
            inv.date,
            inv.number || '',
            inv.control || '',
            cl.rif || '',
            '"' + String(cl.name).replace(/"/g, '""') + '"',
            effectiveStatus(inv),
            inv.currency,
            c.base.toFixed(2),
            c.exento.toFixed(2),
            c.iva.toFixed(2),
            c.igtf.toFixed(2),
            c.pagar.toFixed(2),
          ].join(',');
        });
      const csv = '\uFEFF' + [header.join(',')].concat(rows).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'libro-ventas-avila-factura.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Libro de ventas exportado en CSV (' + rows.length + ' facturas)');
    });

    const clientForm = document.getElementById('new-client-form');
    if (clientForm) {
      clientForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const name = document.getElementById('nc-name').value.trim();
        const rif = document.getElementById('nc-rif').value.trim();
        const address = document.getElementById('nc-address').value.trim();
        const email = document.getElementById('nc-email').value.trim();
        if (!name || !rif) {
          showToast('Completa la razón social y el RIF del cliente');
          return;
        }
        state.clients.push({
          id: 'cl-' + Date.now(),
          name: name,
          rif: rif,
          address: address || 'Caracas, Venezuela',
          email: email || 'contacto@cliente.ve',
          phone: '+58 212-000-0000',
        });
        saveState();
        clientForm.reset();
        renderClients();
        showToast('Cliente agregado al directorio');
      });
    }

    renderRows();
    renderClients();
  }

  // ========================================================================
  // Pantalla 3 · Detalle y Editor con Vista Previa A4 en Vivo (detalle.html)
  // ========================================================================
  function initDetalle() {
    const previewEl = document.getElementById('live-paper');
    if (!previewEl) return;

    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get('id');

    function createBlankDraft() {
      const s = state.settings;
      return {
        id: 'inv-' + Date.now(),
        number: null,
        control: null,
        status: 'borrador',
        clientId: state.clients[0] ? state.clients[0].id : '',
        date: '2026-11-29',
        due: '2026-12-14',
        currency: 'USD',
        rate: s.defaultRate,
        disc: 0,
        igtfOn: true,
        igtfRate: s.igtfRate,
        notes: s.terms,
        lines: [
          { desc: 'Consultoría contable y parametrización mensual', qty: 1, price: 240, iva: 16 },
          { desc: 'Guía digital de facturación (exento)', qty: 1, price: 45, iva: 0 },
        ],
      };
    }

    let current =
      state.invoices.find(function (i) {
        return i.id === requestedId;
      }) || (requestedId === 'nueva' ? createBlankDraft() : state.invoices[3] || createBlankDraft());
    current = JSON.parse(JSON.stringify(current));

    const selInvoice = document.getElementById('select-existing-invoice');
    const selClient = document.getElementById('f-client');
    const inpDate = document.getElementById('f-date');
    const inpDue = document.getElementById('f-due');
    const selCurrency = document.getElementById('f-currency');
    const inpRate = document.getElementById('f-rate');
    const inpDisc = document.getElementById('f-disc');
    const chkIgtf = document.getElementById('f-igtf');
    const inpNotes = document.getElementById('f-notes');
    const linesWrap = document.getElementById('lines-container');
    const statusSlot = document.getElementById('detail-status-badge');
    const titleSlot = document.getElementById('detail-heading');

    function populateSelectors() {
      selInvoice.innerHTML =
        '<option value="nueva">+ Crear nueva factura (borrador)</option>' +
        state.invoices
          .map(function (inv) {
            const cl = clientOf(inv);
            return (
              '<option value="' +
              esc(inv.id) +
              '" ' +
              (inv.id === current.id ? 'selected' : '') +
              '>' +
              esc(inv.number || 'Borrador') +
              ' — ' +
              esc(cl.name) +
              '</option>'
            );
          })
          .join('');

      selClient.innerHTML = state.clients
        .map(function (c) {
          return (
            '<option value="' +
            esc(c.id) +
            '" ' +
            (c.id === current.clientId ? 'selected' : '') +
            '>' +
            esc(c.name) +
            ' (' +
            esc(c.rif) +
            ')</option>'
          );
        })
        .join('');
    }

    function syncFormFields() {
      selClient.value = current.clientId;
      inpDate.value = current.date;
      inpDue.value = current.due;
      selCurrency.value = current.currency;
      inpRate.value = current.rate;
      inpDisc.value = current.disc;
      chkIgtf.checked = Boolean(current.igtfOn);
      inpNotes.value = current.notes || '';
      renderLines();
      refreshPreview();
    }

    function renderLines() {
      linesWrap.innerHTML = current.lines
        .map(function (line, idx) {
          const lineAmt = (Number(line.qty) || 0) * (Number(line.price) || 0);
          return (
            '<div class="line-item" data-idx="' +
            idx +
            '">' +
            '<input class="line-desc" type="text" aria-label="Descripción de línea ' +
            (idx + 1) +
            '" value="' +
            esc(line.desc) +
            '" placeholder="Descripción del producto o servicio">' +
            '<input class="line-qty" type="number" min="0.01" step="any" aria-label="Cantidad de línea ' +
            (idx + 1) +
            '" value="' +
            esc(line.qty) +
            '">' +
            '<input class="line-price" type="number" min="0" step="any" aria-label="Precio unitario de línea ' +
            (idx + 1) +
            '" value="' +
            esc(line.price) +
            '">' +
            '<select class="line-iva" aria-label="Alícuota de IVA de línea ' +
            (idx + 1) +
            '">' +
            '<option value="16" ' +
            (Number(line.iva) === 16 ? 'selected' : '') +
            '>General 16%</option>' +
            '<option value="8" ' +
            (Number(line.iva) === 8 ? 'selected' : '') +
            '>Reducido 8%</option>' +
            '<option value="0" ' +
            (Number(line.iva) === 0 ? 'selected' : '') +
            '>Exento 0%</option>' +
            '</select>' +
            '<span class="line-total" id="lt-' +
            idx +
            '">' +
            fmt(lineAmt) +
            '</span>' +
            '<button type="button" class="btn-icon btn-remove-line" aria-label="Eliminar línea ' +
            (idx + 1) +
            '" ' +
            (current.lines.length === 1 ? 'disabled' : '') +
            '>×</button>' +
            '</div>'
          );
        })
        .join('');
    }

    function refreshPreview() {
      const st = effectiveStatus(current);
      titleSlot.textContent = current.number ? 'Factura ' + current.number : 'Nueva factura (borrador)';
      statusSlot.innerHTML = statusBadge(st);
      current.lines.forEach(function (l, idx) {
        const el = document.getElementById('lt-' + idx);
        if (el) el.textContent = fmt((Number(l.qty) || 0) * (Number(l.price) || 0));
      });
      previewEl.innerHTML = paperMarkup(current);
    }

    linesWrap.addEventListener('input', function (e) {
      const row = e.target.closest('.line-item');
      if (!row) return;
      const idx = Number(row.dataset.idx);
      const item = current.lines[idx];
      if (!item) return;
      if (e.target.classList.contains('line-desc')) item.desc = e.target.value;
      if (e.target.classList.contains('line-qty')) item.qty = Number(e.target.value) || 0;
      if (e.target.classList.contains('line-price')) item.price = Number(e.target.value) || 0;
      if (e.target.classList.contains('line-iva')) item.iva = Number(e.target.value) || 0;
      refreshPreview();
    });

    linesWrap.addEventListener('click', function (e) {
      const rm = e.target.closest('.btn-remove-line');
      if (!rm || current.lines.length <= 1) return;
      const idx = Number(rm.closest('.line-item').dataset.idx);
      current.lines.splice(idx, 1);
      renderLines();
      refreshPreview();
    });

    document.getElementById('btn-add-line').addEventListener('click', function () {
      current.lines.push({ desc: '', qty: 1, price: 0, iva: state.settings.ivaDefault });
      renderLines();
      refreshPreview();
    });

    [selClient, inpDate, inpDue, selCurrency, inpRate, inpDisc, chkIgtf, inpNotes].forEach(function (el) {
      el.addEventListener('input', function () {
        current.clientId = selClient.value;
        current.date = inpDate.value;
        current.due = inpDue.value;
        if (el === selCurrency) {
          current.currency = selCurrency.value;
          current.igtfOn = current.currency === 'USD';
          chkIgtf.checked = current.igtfOn;
        } else {
          current.igtfOn = chkIgtf.checked;
        }
        current.rate = Number(inpRate.value) || 0;
        current.disc = Number(inpDisc.value) || 0;
        current.notes = inpNotes.value;
        refreshPreview();
      });
    });

    selInvoice.addEventListener('change', function () {
      if (selInvoice.value === 'nueva') {
        current = createBlankDraft();
      } else {
        const found = state.invoices.find(function (i) {
          return i.id === selInvoice.value;
        });
        if (found) current = JSON.parse(JSON.stringify(found));
      }
      syncFormFields();
    });

    function upsertCurrent() {
      const idx = state.invoices.findIndex(function (i) {
        return i.id === current.id;
      });
      if (idx >= 0) state.invoices[idx] = JSON.parse(JSON.stringify(current));
      else state.invoices.push(JSON.parse(JSON.stringify(current)));
      saveState();
      populateSelectors();
    }

    document.getElementById('btn-save-draft').addEventListener('click', function () {
      upsertCurrent();
      showToast('Cambios guardados localmente');
    });

    document.getElementById('btn-emit').addEventListener('click', function () {
      if (!current.lines.some(function (l) { return String(l.desc).trim() && Number(l.qty) > 0; })) {
        showToast('Agrega al menos un renglón con descripción y cantidad > 0');
        return;
      }
      if (!current.number) {
        const s = state.settings;
        current.number = s.prefix + String(s.nextNumber).padStart(s.pad, '0');
        current.control = s.controlPrefix + String(s.nextControl).padStart(s.pad, '0');
        s.nextNumber += 1;
        s.nextControl += 1;
      }
      current.status = 'emitida';
      upsertCurrent();
      refreshPreview();
      showToast('Factura emitida con correlativo ' + current.number);
    });

    document.getElementById('btn-mark-paid').addEventListener('click', function () {
      if (!current.number) {
        showToast('Primero emite la factura para asignarle correlativo');
        return;
      }
      current.status = 'pagada';
      upsertCurrent();
      refreshPreview();
      showToast('Factura ' + current.number + ' marcada como pagada');
    });

    document.getElementById('btn-void').addEventListener('click', function () {
      if (!current.number) {
        showToast('Un borrador sin emitir no consume número correlativo');
        return;
      }
      current.status = 'anulada';
      upsertCurrent();
      refreshPreview();
      showToast('Factura ' + current.number + ' anulada (correlativo preservado)');
    });

    document.getElementById('btn-print').addEventListener('click', function () {
      window.print();
    });

    populateSelectors();
    syncFormFields();
  }

  document.addEventListener('DOMContentLoaded', function () {
    initHome();
    initListado();
    initDetalle();
  });
})();
