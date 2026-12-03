(() => {
    const paths = {
        organization: '/node/organization', members: '/node/members', groups: '/node/resource-groups', roles: '/node/roles',
        resources: '/node/resources', quota: '/node/subscription', profile: '/account/profile', usage: '/account/usage', notifications: '/account/notifications',
    };
    const labels = {
        organization: ['Organization', '组织'], members: ['Members', '成员'], groups: ['Groups', '资源组'], roles: ['Roles', '角色'],
        resources: ['Resources', '资源'], quota: ['Organization Usage', '组织用量'], profile: ['Personal Settings', '个人设置'],
        usage: ['Resource Usage', '资源用量'], notifications: ['Notifications', '通知'],
    };
    const glyphs = { organization: 'Building2', members: 'UserRound', groups: 'Users', roles: 'ShieldCheck', resources: 'Layers', quota: 'Gauge', profile: 'UserRound', usage: 'Gauge', notifications: 'Bell' };
    const scenes = {
        personalOnlyMember: ['Personal Edition Only', '仅加入个人版'], multiOrgMember: ['Personal Edition and Another Organization', '同时加入其他组织'],
        otherOrgOnlyMember: ['No Personal Edition Membership', '未加入个人版'], multiOrgAdmin: ['Other Organization · Admin', '其他组织 · 管理员'],
    };
    const store = 'hfl-personal-subscription-organization-context';
    function restore() {
        try {
            const entry = JSON.parse(sessionStorage.getItem(store));
            if (entry?.scene === 'otherOrgOnlyMember') return { scene: entry.scene, profile: 'organizationMember' };
            if (entry?.scene === 'multiOrgMember' || entry?.scene === 'multiOrgAdmin') return { scene: entry.scene, profile: entry.profile === 'organizationMember' ? entry.profile : 'personalA' };
        } catch { }
        return { scene: 'personalOnlyMember', profile: 'personalA' };
    }
    function persist(scene, profile) { try { sessionStorage.setItem(store, JSON.stringify({ scene, profile })); } catch { } }
    function menu(scene) {
        return scene === 'multiOrgAdmin' ? ['organization', 'members', 'groups', 'roles', 'resources', 'quota'] : scene === 'multiOrgMember' ? ['groups', 'resources'] : [];
    }
    const account = ['profile', 'usage', 'notifications'];
    function entry(scene) { return paths[menu(scene)[0] || 'profile']; }
    function allowed(path, scene) { return [...menu(scene), ...account].some(key => paths[key] === path) ? path : entry(scene); }

    const when = '2026-11-25 09:30:00';
    const resourceRows = [
        ['ops-backup-01', 'Source Host', 'Alex', 'Operations', 'Active'],
        ['ops-backup-storage', 'Object Storage', 'Morgan', 'Operations', 'Active'],
        ['security-gateway', 'Gateway', 'Sam', 'Security', 'Inactive'],
    ];
    const usageRows = [
        ['Source Hosts', '源主机', '2', '20', 10], ['Source NAS', '源端 NAS', '0'], ['Proxy Hosts', '代理主机', '0'],
        ['Object Storage', '对象存储', '1', '10', 10], ['Target NAS', '目标端 NAS', '0'], ['Local Disks', '本地磁盘', '0'],
        ['Backup Configurations', '备份配置', '0'], ['Backup Storage', '备份存储容量', '72 GB', '1 TB', 7],
        ['Private Data Gateways', '私有数据网关', '0'], ['Public Gateway Capacity', '公共网关容量', '8 GB', '100 GB', 8],
        ['AI Tokens', 'AI Token', '24,000', '500K tokens', 5], ['Alert Rules', '告警规则', '0'],
    ];
    const words = {
        Name: '名称', Type: '类型', Owner: '所有者', Groups: '资源组', Status: '状态', Active: '启用', Inactive: '停用',
        Members: '成员', Resources: '资源', Description: '描述', Permissions: '权限', Enabled: '启用', Added: '加入时间',
        Administrator: '管理员', Member: '成员', 'Organization Role': '组织角色', 'Source Host': '源主机', 'Object Storage': '对象存储', Gateway: '网关',
        'Daily backup and storage resources': '日常备份与存储资源', 'Resources reserved for the security team': '安全团队专用资源',
        'Organization-level administration of members, protection, Insights, and operations. Resource scope is configured when assigning the Role.': '管理组织成员、数据保护、洞察和运维。分配角色时配置资源范围。',
        'View organization information and owned resource metadata. Additional business permissions must be assigned explicitly.': '查看组织信息及拥有的资源元数据。其他业务权限需要显式分配。',
    };
    let state = { scope: '', query: '', type: '', status: '', group: '', page: 1, size: 30, detail: null, tab: '', folded: {}, collapsed: false, dropdown: false };
    const customIcons = {
        Building2: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M6 11H3v10h18V8h-3M10 8h4m-4 4h4m-4 9v-5h4v5"/>',
        Users: '<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-16a3 3 0 0 1 0 6m1 3a5 5 0 0 1 4 5v2"/>',
        Search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
        LockKeyhole: '<circle cx="15.5" cy="8.5" r="5.5"/><path d="m12 13-8 8H2v-3l8-8m6-2h.01"/>',
    };

    function render(root, ctx) {
        const { zh, scene, personal, path, view, icon, esc, on } = ctx;
        const tr = (english, chinese) => zh ? chinese : english;
        const localized = value => zh ? words[value] || value : value;
        const name = key => labels[key][zh ? 1 : 0];
        const other = tr('Other Organization', '其他组织');
        const personalName = tr('Personal Edition', '个人版');
        const admin = scene === 'multiOrgAdmin';
        const key = Object.keys(paths).find(item => paths[item] === path);
        const glyph = key => {
            const symbol = glyphs[key] || key;
            return customIcons[symbol] ? `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${customIcons[symbol]}</svg>` : icon(symbol, ' aria-hidden="true"');
        };
        const scope = `${scene}:${path}`;
        if (state.scope !== scope) state = { ...state, scope, query: '', type: '', status: '', group: '', page: 1, detail: null, tab: '', size: key === 'notifications' ? 20 : 30 };
        const handler = (event, action) => on(event, action, []);
        const top = root.querySelector('.toptools');
        if (top) {
            top.closest('.topbar').classList.add('op-topbar');
            const accountLabel = top.querySelector('.user-chip > span');
            if (accountLabel) accountLabel.textContent = tr('Account', '账户');
        }
        if (top && (scene === 'multiOrgAdmin' || scene === 'multiOrgMember')) {
            const choose = (profile, text) => `<button type="button" role="menuitem" ${handler('click', () => { state.dropdown = false; if ((profile === 'personalA') !== personal) ctx.confirm(profile); })}>${glyph('organization')} ${esc(text)}${((profile === 'personalA') === personal) ? '<span class="op-current-dot"></span>' : ''}</button>`;
            top.insertAdjacentHTML('afterbegin', `<div class="op-switcher"><button type="button" class="op-switcher-trigger" aria-label="${esc(personal ? personalName : other)}" aria-haspopup="menu" aria-expanded="${state.dropdown}" ${handler('click', () => { state.dropdown = !state.dropdown; })}>${glyph('organization')}<span>${esc(personal ? personalName : other)}</span>${glyph('ChevronDown')}</button>${state.dropdown ? `<div class="op-switcher-menu" role="menu">${choose('personalA', personalName)}${choose('organizationMember', other)}</div>` : ''}</div>`);
        }

        const fieldset = root.querySelector('.scenario-profiles');
        if (fieldset) fieldset.innerHTML = `<legend>${tr('Organization Membership', '组织成员身份')}</legend>${Object.entries(scenes).map(([id, text]) => `<button class="btn" type="button" aria-pressed="${scene === id}" ${handler('click', () => ctx.select(id))}>${esc(text[zh ? 1 : 0])}</button>`).join('')}`;
        if (!personal) {
            const nav = root.querySelector('.topnav');
            const controls = root.querySelectorAll('.notification-trigger, .account-menu button');
            if (nav) {
                const configuration = nav.querySelector('button:nth-child(4)');
                if (configuration) bind(configuration, () => ctx.navigate(entry(scene)));
            }
            for (const control of controls) {
                const text = `${control.textContent} ${control.title}`;
                const destination = text.includes(name('notifications')) ? paths.notifications : text.includes(name('profile')) ? paths.profile : null;
                if (destination) bind(control, () => ctx.navigate(destination));
            }
            root.querySelector('.overview-plan-summary')?.remove();
        }
        if (view !== 'organization-configuration' || !key) return;

        function bind(control, action) {
            const template = document.createElement('template');
            template.innerHTML = `<button ${handler('click', action)}></button>`;
            control.dataset.onClick = template.content.firstElementChild.dataset.onClick;
        }

        const section = (id, title, entries) => entries.length ? `<nav aria-label="${esc(title)}"><h2><button type="button" aria-expanded="${!state.folded[id]}" ${handler('click', () => { state.folded[id] = !state.folded[id]; })}>${esc(title)}${glyph('ChevronDown')}</button></h2>${!state.folded[id] || state.collapsed ? `<div class="bc-sidebar-links">${entries.map(item => `<a href="#${paths[item]}" title="${esc(name(item))}" aria-label="${esc(name(item))}" ${item === key ? 'aria-current="page"' : ''}>${glyph(item)}<span>${esc(name(item))}</span></a>`).join('')}</div>` : ''}</nav>` : '';
        const openDetail = (row, cells) => { state.detail = { row, cells }; state.tab = ''; };
        const status = value => `<span class="op-tag${value === 'Inactive' ? ' muted' : ''}">${esc(localized(value))}</span>`;
        const change = (property, value) => { state[property] = value; state.page = 1; };
        const options = (property, title, choices) => `<select aria-label="${esc(title)}" data-selected="${esc(state[property])}" ${handler('change', event => change(property, event.target.value))}><option value="">${esc(title)}</option>${choices.map(value => `<option ${state[property] === value ? 'selected' : ''} value="${esc(value)}">${esc(localized(value))}</option>`).join('')}</select>`;
        const search = `<label class="op-search">${glyph('Search')}<input aria-label="${tr('Search', '搜索')}" placeholder="${tr('Search', '搜索')}" value="${esc(state.query)}" ${handler('input', event => change('query', event.target.value))}></label>`;
        const refresh = `<button type="button" class="op-refresh" aria-label="${tr('Refresh', '刷新')}" title="${tr('Refresh', '刷新')}" ${handler('click', () => { state.page = 1; })}>${glyph('RefreshCw')}</button>`;
        const pager = count => `<div class="op-pagination"><span>${tr(`Total ${count}`, `共 ${count} 条`)}</span><select aria-label="${tr('Page size', '每页条数')}" ${handler('change', event => { state.size = Number(event.target.value); state.page = 1; })}>${[10, 20, 30, 50].map(size => `<option value="${size}" ${state.size === size ? 'selected' : ''}>${tr(`${size}/page`, `${size} 条/页`)}</option>`).join('')}</select><button type="button" ${state.page <= 1 ? 'disabled' : ''} ${handler('click', () => { state.page--; })} aria-label="${tr('Previous page', '上一页')}">‹</button><strong>${state.page}</strong><button type="button" ${state.page * state.size >= count ? 'disabled' : ''} ${handler('click', () => { state.page++; })} aria-label="${tr('Next page', '下一页')}">›</button>${key === 'members' || key === 'notifications' ? '' : `<label>${tr('Go to', '前往')} <input aria-label="${tr('Page', '页码')}" type="number" min="1" max="${Math.max(1, Math.ceil(count / state.size))}" value="${state.page}" ${handler('change', event => { state.page = Math.max(1, Math.min(Number(event.target.value) || 1, Math.ceil(count / state.size))); })}></label>`}</div>`;
        function list(headings, rows, { picks = false, filters = '', notification = false } = {}) {
            const filtered = rows.filter(row => (!state.query || row.some(value => localized(value).toLowerCase().includes(state.query.toLowerCase()))) && (!state.type || row[1] === state.type) && (!state.status || row[4] === state.status) && (!state.group || row[3] === state.group));
            const visible = filtered.slice((state.page - 1) * state.size, state.page * state.size);
            return `<div class="op-toolbar">${notification ? `<button class="op-refresh op-mark" disabled>${tr('Mark All Read', '全部标为已读')}</button>` : search}${filters}${refresh}</div><div class="op-scroll"><table class="op-table op-table-${key}"><thead><tr>${picks ? '<th class="op-checkbox"><input type="checkbox" disabled aria-label="Select all"></th>' : ''}${headings.map(label => `<th scope="col">${esc(localized(label))}</th>`).join('')}</tr></thead><tbody>${visible.map(row => `<tr>${picks ? '<td class="op-checkbox"><input type="checkbox" disabled aria-label="Select row"></td>' : ''}${row.map((cell, column) => `<td>${column === 0 ? `<button class="op-row-link" type="button" ${handler('click', () => notification ? ctx.navigate(paths.usage) : openDetail(row, headings))}>${notification ? `<span class="op-notice-icon">${glyph('Bell')}</span><span><span>${esc(cell)}</span><small>${tr('Review your usage in this organization under your account settings.', '可以在个人设置中查看本组织内的用量。')}</small></span>` : esc(localized(cell))}</button>` : ['Active', 'Inactive', 'Enabled'].includes(cell) ? status(cell) : esc(localized(cell))}</td>`).join('')}</tr>`).join('')}${visible.length ? '' : `<tr><td colspan="${headings.length + Number(picks)}" class="op-empty">${tr('No matching records', '没有匹配的记录')}</td></tr>`}</tbody></table></div>${pager(filtered.length)}`;
        }
        const fields = (entries, extra = '') => `<dl class="op-fields ${extra}">${entries.map(([term, value]) => `<div><dt>${esc(term)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
        const profileCard = (title, image, content, color = '') => `<section class="op-profile-card"><h2><span class="op-profile-icon ${color}">${glyph(image)}</span>${esc(title)}</h2>${content}</section>`;
        const usage = (organization = key === 'quota') => {
            const rows = organization ? [['Members', '成员', '3', '25', 12], ...usageRows] : usageRows;
            return `${organization ? `<h2 class="op-usage-heading">${name('usage')}</h2>` : ''}<div class="op-usage-grid ${organization ? 'org' : ''}">${rows.map(([label, cn, amount, limit, pct]) => `<div class="op-meter"><div><span>${esc(tr(label, cn))}</span><strong>${limit && organization ? `${amount === '24,000' ? '24K' : amount} / ${limit}` : amount}</strong></div><div><span class="op-track"><i style="width:${organization ? pct || 0 : 0}%"></i></span><span>${limit && organization ? `${pct}%` : tr('Unlimited', '不限')}</span></div></div>`).join('')}</div>`;
        };
        const groups = [ ['Operations', '2', '2', 'Daily backup and storage resources'], ['Security', '1', '1', 'Resources reserved for the security team'] ];
        const roles = [ ['Administrator', '1', '2', 'Enabled', 'Organization-level administration of members, protection, Insights, and operations. Resource scope is configured when assigning the Role.'], ['Member', '1', '2', 'Enabled', 'View organization information and owned resource metadata. Additional business permissions must be assigned explicitly.'] ];
        let content;
        switch (key) {
            case 'organization': content = `<div class="op-organization"><h2><span>${glyph('organization')}</span>${esc(other)}</h2>${fields([[tr('Organization ID', '组织 ID'), 'preview-other'], [name('members'), '3'], [tr('Owner', '所有者'), 'morgan@example.test'], [tr('Created', '创建时间'), when]])}</div>`; break;
            case 'members': content = list(['Name', 'Organization Role', 'Groups', 'Status', 'Added'], [['alex@example.test', 'Administrator', 'Operations', 'Active', when], ['morgan@example.test', 'Owner', 'Operations', 'Active', when], ['sam@example.test', 'Member', 'Security', 'Active', when]]); break;
            case 'groups': content = list(['Name', 'Members', 'Resources', 'Description'], admin ? groups : groups.slice(0, 1)); break;
            case 'roles': content = list(['Name', 'Members', 'Permissions', 'Status', 'Description'], roles); break;
            case 'resources': content = list(['Name', 'Type', 'Owner', 'Groups', 'Status'], admin ? resourceRows : resourceRows.slice(0, 2), { picks: true, filters: options('type', tr('All Types', '所有类型'), admin ? ['Source Host', 'Object Storage', 'Gateway'] : ['Source Host', 'Object Storage']) + options('status', tr('All Statuses', '所有状态'), admin ? ['Active', 'Inactive'] : ['Active']) + options('group', tr('All Groups', '所有资源组'), admin ? ['Operations', 'Security'] : ['Operations']) }); break;
            case 'quota': case 'usage': content = usage(); break;
            case 'profile': content = `<div class="op-profile">${profileCard(tr('Account Info', '账户信息'), 'profile', `<div class="op-identity"><b>A</b><span>Alex</span><em>${admin ? tr('Admin', '管理员') : tr('Member', '成员')}</em></div>${fields([[tr('Username', '用户名'), 'Alex'], [tr('Email', '邮箱'), 'alex@example.test'], [tr('Created At', '创建时间'), when]])}`)}${profileCard(tr('Change Password', '修改密码'), 'LockKeyhole', `<div>${tr('Unable to load password settings. Please retry.', '无法加载密码设置，请重试。')}</div><button type="button" class="op-refresh op-mark" ${handler('click', () => {})}>${tr('Retry', '重试')}</button>`, 'green')}${profileCard(tr('Last Sign-In', '上次登录'), 'ShieldCheck', fields([[tr('Time', '时间'), 'N/A'], [tr('IP Address', 'IP 地址'), 'N/A'], [tr('Location', '位置'), 'N/A']], 'muted'), 'orange')}</div>`; break;
            case 'notifications': content = list([tr('Notification', '通知'), tr('Read Status', '阅读状态'), tr('Received At', '接收时间')], [[tr('Resource usage updated', '资源用量已更新'), tr('Read', '已读'), when]], { notification: true }); break;
        }
        const currentDetail = state.detail;
        const closeDetail = () => { state.detail = null; };
        const tabs = key === 'groups' ? (admin ? ['details', 'members', 'resources'] : ['details', 'resources']) : key === 'members' ? ['details', 'usage'] : [];
        const general = tr('General', '常规');
        const detailsCard = (title, entries) => `<section class="op-details-card"><h3>${esc(title)}</h3><dl>${entries.map(([term, value, wide]) => `<div${wide ? ' class="wide"' : ''}><dt>${esc(localized(term))}</dt><dd>${['Active', 'Inactive', 'Enabled'].includes(value) ? status(value) : esc(localized(value))}</dd></div>`).join('')}</dl></section>`;
        const subtable = (headings, rows) => `<div class="op-scroll"><table class="op-table"><thead><tr>${headings.map(label => `<th scope="col">${esc(localized(label))}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${esc(localized(cell))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
        function detailBody(detail) {
            const row = detail.row;
            if (state.tab === 'usage') return row[0] === 'alex@example.test' ? usage(false) : `<p>${tr('Usage data is unavailable.', '暂无法获取用量。')}</p>`;
            if (state.tab === 'resources') return subtable(['Name', 'Type', 'Status'], resourceRows.filter(resource => resource[3] === row[0]).map(resource => [resource[0], resource[1], resource[4]]));
            if (state.tab === 'members') return subtable(['Name', tr('Email', '邮箱'), 'Status'], row[0] === 'Operations' ? [['Alex', 'alex@example.test', 'Active'], ['Morgan', 'morgan@example.test', 'Active']] : [['Sam', 'sam@example.test', 'Active']]);
            if (key === 'resources') return detailsCard(general, [['Name', row[0]], ['Status', row[4]], ['Type', row[1]], ['ID', String(resourceRows.indexOf(row) + 1)], ['Owner', row[2]], [tr('Created By', '创建者'), 'Morgan'], ['Groups', row[3], true]]);
            if (key === 'groups') return detailsCard(general, [['Name', row[0], true], ['Members', row[1], true], ['Resources', row[2]], ['Description', row[3], true]]);
            if (key === 'members') return detailsCard(general, [['Name', row[0]], ['Status', row[3]], ['Organization Role', row[1]], [tr('Business Resource Scope', '业务资源范围'), '—'], ['Added', row[4], true]]) + subtable([tr('Group', '资源组'), tr('Group Role', '资源组角色')], [[row[2], 'Member']]);
            return detailsCard(general, [['Name', row[0]], ['Status', row[3]], ['Members', row[1]], ['Permissions', row[2]], ['Description', row[4], true]]) + detailsCard(tr('Permissions', '权限'), [[tr('Configuration', '配置'), `${row[0] === 'Administrator' ? `${name('organization')} · ${name('members')}` : `${name('groups')} · ${name('resources')}`} · ${tr('View', '查看')}`, true]]);
        }
        const drawer = currentDetail ? `<dialog class="op-drawer" data-org-drawer aria-labelledby="op-drawer-title" ${handler('close', closeDetail)} ${handler('click', event => { if (event.target.matches('.op-drawer')) closeDetail(); })}><header><h2 id="op-drawer-title">${esc(localized(currentDetail.row[0]))}</h2><button class="op-refresh" type="button" aria-label="${tr('Close', '关闭')}" ${handler('click', closeDetail)}>×</button></header><div class="op-drawer-body">${tabs.length ? `<div class="op-detail-tabs">${tabs.map(tab => `<button type="button" aria-pressed="${(state.tab || 'details') === tab}" ${handler('click', () => { state.tab = tab; })}>${tab === 'details' ? general : name(tab)}</button>`).join('')}</div>` : ''}${detailBody(currentDetail)}</div></dialog>` : '';
        const shell = root.querySelector('.bc-console > .app');
        if (shell) {
            shell.classList.add('op-layout');
            shell.innerHTML = `<aside class="sidebar op-sidebar ${state.collapsed ? 'collapsed' : ''}"><div class="bc-sidebar-navigation">${section('org', tr('Organization Management', '组织管理'), menu(scene))}${section('account', tr('Account', '账户'), account)}</div><button type="button" class="sidebar-footer" aria-label="${state.collapsed ? tr('Expand sidebar', '展开侧栏') : tr('Collapse sidebar', '收起侧栏')}" ${handler('click', () => { state.collapsed = !state.collapsed; })}>${glyph(state.collapsed ? 'ChevronRight' : 'ChevronLeft')}</button></aside><main class="op-main"><h1>${esc(name(key))}</h1><section class="op-surface">${content}</section></main>${drawer}`;
        }
    }
    function closeDropdown() { const wasOpen = state.dropdown; state.dropdown = false; return wasOpen; }
    window.OrganizationPreview = { restore, persist, allowed, entry, render, closeDropdown };
})();
