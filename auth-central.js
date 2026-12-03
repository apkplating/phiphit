/* ══════════════════════════════════════════════════════════
   APK PLATING — ระบบสิทธิ์กลาง (Central Auth)
   ══════════════════════════════════════════════════════════
   วิธีใช้ในแต่ละระบบ:
     1. ใส่ <script src="auth-central.js"></script> ก่อนสคริปต์หลักของหน้า
     2. ตั้งชื่อระบบของไฟล์นี้ด้วย: var SYSTEM_KEY = 'job_master';
        (ค่าที่ใช้ได้: job_master, bl_stock, part_master, chem_master, po_master,
                       plating_v4, plating_v5_b2, plating_v6_r1, apk_hr, auth_admin,
                       doc_control, kpi, qc100, tagcard)
     3. ตอน login เรียก:
          CentralAuth.login(pin, SYSTEM_KEY).then(function(result){
            if (!result.ok) { แสดง error; return; }
            var role = result.role; // 'admin' | 'operator' | 'viewer' | 'none'
            var tabs = result.tabs; // null = เห็นทุกแท็บ, หรือ array ของ tab id ที่อนุญาต
            var user = result.user; // {pin, name, permissions:{...}}
            var nobillApprove = result.nobillApprove; // (ใหม่) true = อนุมัติ "บันทึกแบบไม่ระบุบิล" ได้ (ดูข้อ 6)
            // เก็บไว้ใช้กับ applyRole() ที่มีอยู่เดิมของระบบนั้นๆ
          });
     4. role ที่ได้กลับมาจะตรงกับ role เดิมที่ระบบใช้อยู่แล้ว
        (admin / operator / viewer) — ใส่ลง currentRole ตามปกติ
        ถ้า role === 'none' หรือ login ไม่สำเร็จ ให้ปฏิเสธการเข้าใช้งาน

     5. (ใหม่) สิทธิ์ระดับแท็บ — result.tabs:
        - ถ้า result.tabs === null  → ผู้ใช้เห็นทุกแท็บของระบบนี้ตามปกติ
          (ไม่มีการจำกัดเพิ่มเติม นี่คือค่า default สำหรับผู้ใช้เดิมทุกคน
          ทำให้ผู้ใช้ที่มีอยู่แล้วไม่ได้รับผลกระทบ — backward compatible)
        - ถ้า result.tabs เป็น array เช่น ['board','in','history']
          → ผู้ใช้เห็น "เฉพาะ" แท็บที่อยู่ใน array นี้เท่านั้น
          (admin จะได้ tabs === null เสมอ ไม่ว่าจะตั้งค่าอะไรไว้)
        ใช้ใน applyRole() ของแต่ละไฟล์ เพื่อซ่อนปุ่มแท็บ/หน้าที่ไม่อนุญาต เช่น:
          document.querySelectorAll('.tab-btn').forEach(function(btn, i){
            var tabId = TAB_IDS[i]; // เรียงตามลำดับปุ่มในหน้า
            if (tabs && tabs.indexOf(tabId) === -1) btn.style.display = 'none';
          });

     6. (ใหม่) สิทธิ์อนุมัติ "บันทึกแบบไม่ระบุบิล" — result.nobillApprove:
        - ใช้เฉพาะระบบที่ nobillApprovable:true ใน SYSTEM_LIST (plating_v4/v5_b2/v6_r1)
        - เป็น boolean แยกอิสระจาก role หลัก — ตั้งค่าได้จากหน้า auth_admin โดยไม่ต้อง
          ยกสิทธิ์ "แอดมิน" เต็มระบบให้ (เหมาะกับหัวหน้าไลน์ที่ต้องอนุมัติแต่ไม่ควรมีสิทธิ์
          ลบประวัติ/เข้าตั้งค่า)
        - role === 'admin' จะได้ nobillApprove === true เสมอ (อนุมัติได้อยู่แล้วในตัว)
        - เก็บใน permissions[systemKey + '_nobill'] = true (ไม่มีคีย์นี้ = false)

     7. (ใหม่) สิทธิ์อนุมัติ "เติมเคมีด้วยมือ" — result.manualDoseApprove:
        - ใช้เฉพาะระบบที่ manualDoseApprovable:true ใน SYSTEM_LIST (plating_v4/v5_b2/v6_r1)
        - ทำงานแบบเดียวกับข้อ 6 ทุกประการ แต่แยกอิสระเป็นสิทธิ์ของตัวเอง
          (ไม่ผูกกับ nobillApprove — ตั้งให้แยกกันได้ เช่น อนุมัติ NOBILL ได้แต่เติมมือไม่ได้ หรือกลับกัน)
        - role === 'admin' จะได้ manualDoseApprove === true เสมอ
        - เก็บใน permissions[systemKey + '_manualdose'] = true (ไม่มีคีย์นี้ = false)

     8. (ใหม่) สิทธิ์ "ข้ามตรวจสอบคงเหลือ" (โหมดแก้ไขสต๊อกเก่า) — result.stockOverrideApprove:
        - ใช้เฉพาะระบบที่ stockOverrideApprovable:true ใน SYSTEM_LIST (ตอนนี้คือ job_master)
        - ทำงานแบบเดียวกับข้อ 6/7 ทุกประการ — ตั้งได้ที่หน้า auth_admin โดยไม่ต้องยกสิทธิ์แอดมินเต็มระบบ
          เหมาะกับเคสเคลียร์/ปรับยอดสต๊อกเก่าให้ตรงของจริง โดยยังไม่อยากให้เข้าถึงฟังก์ชันแอดมินอื่นๆ
        - role === 'admin' จะได้ stockOverrideApprove === true เสมอ
        - เก็บใน permissions[systemKey + '_stockoverride'] = true (ไม่มีคีย์นี้ = false)

   หมายเหตุสำคัญ:
     - ถ้าเชื่อมต่อ Firebase ไม่ได้ (ออฟไลน์/error) ระบบจะ "ปฏิเสธ login"
       เสมอ ไม่มี fallback ไปใช้ค่าที่ cache ไว้ — เพื่อความปลอดภัย
     - ข้อมูลผู้ใช้ทั้งหมดเก็บที่ Firebase path เดียว: /auth-central.json
       ใช้ร่วมกันทุกระบบ (รวม plating_v4/v5_b2/v6_r1 ด้วย)
     - doc_control ใช้คีย์สิทธิ์เพิ่มเติม permissions.doc_control_depts
       (array ของชื่อแผนกที่ PIN นี้มีสิทธิ์เซ็นอนุมัติ/ดูเอกสารแทน) —
       จัดการได้จากหน้า "ตั้งค่า > สิทธิ์ผู้ใช้" ภายใน doc_control.html เอง
   ══════════════════════════════════════════════════════════ */

(function (global) {
  'use strict';

  var AUTH_DB_URL = 'https://platingapp-92e21-c1346-default-rtdb.asia-southeast1.firebasedatabase.app';
  var AUTH_PATH   = AUTH_DB_URL + '/auth-central.json';

  // รายการระบบทั้งหมดที่อยู่ใน permission matrix — ใช้แสดงผลในหน้า auth_admin
  // และใช้ตรวจสอบว่า key ที่ใส่มาถูกต้อง
  //
  // tabs: รายการแท็บ/หน้าย่อยของระบบนั้น { id, label } — id ต้องตรงกับ
  // ตัวที่ใช้เรียก tab('...') หรือ switchTab('...') ในไฟล์จริงของระบบนั้น
  // ใช้สำหรับ auth_admin (ติ๊กเลือกแท็บที่อนุญาต) และ login() (คืนค่า tabs ที่อนุญาต)
  var SYSTEM_LIST = [
    {
      key: 'po_master', label: 'PO จัดซื้อ', group: 'สำนักงาน & ทะเบียนกลาง',
      tabs: [
        { id: 'list',    label: 'รายการ PO' },
        { id: 'new',     label: 'สร้าง PO ใหม่' },
        { id: 'vendors', label: 'ผู้ขาย/Vendor' },
        { id: 'summary', label: 'สรุปยอดซื้อ' }
      ]
    },
    {
      key: 'job_master', label: 'Job Master', group: 'สำนักงาน & ทะเบียนกลาง', stockOverrideApprovable: true,
      tabs: [
        { id: 'board',     label: 'ภาพรวม' },
        { id: 'in',        label: 'รับงานเข้า' },
        { id: 'out',       label: 'ออก INV ขาย' },
        { id: 'history',   label: 'ประวัติ' },
        { id: 'sales',     label: 'ยอดขาย' },
        { id: 'pricelist', label: 'ทะเบียนราคา' },
        { id: 'customers', label: 'ทะเบียนลูกค้า' }
      ]
    },
    {
      key: 'bl_stock', label: 'B/L Stock', group: 'สำนักงาน & ทะเบียนกลาง',
      tabs: [
        { id: 'stock',    label: 'Stock Board' },
        { id: 'delivery', label: 'Delivery' },
        { id: 'history',  label: 'ประวัติ' }
      ]
    },
    {
      key: 'part_master', label: 'Part Master', group: 'สำนักงาน & ทะเบียนกลาง',
      tabs: [
        { id: 'list', label: 'รายการชิ้นงาน' },
        { id: 'add',  label: 'เพิ่มชิ้นงาน' },
        { id: 'calc', label: 'คำนวณน้ำหนัก' }
      ]
    },
    {
      key: 'chem_master', label: 'Chem Master', group: 'สำนักงาน & ทะเบียนกลาง', editInApprovable: true,
      tabs: [
        { id: 'stock', label: 'Stock Card' },
        { id: 'in',    label: 'รับเข้า' },
        { id: 'items', label: 'รายการเคมี' }
      ]
    },
    {
      key: 'doc_control', label: 'ควบคุมเอกสาร (ISO)', group: 'คุณภาพ & ISO',
      tabs: [
        { id: 'new',     label: 'สร้างคำขอ' },
        { id: 'pending', label: 'รออนุมัติ' },
        { id: 'library', label: 'คลังเอกสาร' },
        { id: 'admin',   label: 'ตั้งค่า' }
      ]
    },
    {
      key: 'kpi', label: 'KPI', group: 'คุณภาพ & ISO',
      tabs: [
        { id: 'dashboard', label: 'แดชบอร์ด' },
        { id: 'entry',     label: 'กรอกข้อมูล' },
        { id: 'admin',     label: 'ตั้งค่า' }
      ]
    },
    {
      key: 'car', label: 'CAR/PAR', group: 'คุณภาพ & ISO',
      tabs: [
        { id: 'list',   label: 'รายการ CAR/PAR' },
        { id: 'detect', label: 'ตรวจพบจาก KPI' },
        { id: 'new',    label: 'สร้างใหม่ (มือ)' },
        { id: 'detail', label: 'รายละเอียด' }
      ]
    },
    {
      key: 'analytics', label: 'Analytics', group: 'คุณภาพ & ISO',
      tabs: [
        { id: 'dashboard', label: 'แดชบอร์ด' }
      ]
    },
    {
      key: 'qc100', label: 'QC 100%', group: 'คุณภาพ & ISO',
      tabs: [
        { id: 'form', label: 'บันทึกผลตรวจ / ประวัติ' }
      ]
    },
    {
      key: 'tagcard', label: 'Tag Card', group: 'คุณภาพ & ISO',
      tabs: [
        { id: 'form', label: 'พิมพ์ใบกำกับผลิตภัณฑ์' },
        { id: 'ics',  label: 'ทะเบียน Standard (ICS)' },
        { id: 'archive', label: 'คลัง ICS (ค้นหา/สำเนา PDF)' }
      ]
    },
    {
      // ไม่ใช่หน้าเว็บ — เป็นสิทธิ์จัดการ "รหัสผ่านลูกค้าเปิดดูใบ ICS" ใน auth_admin.html (เฉพาะ role แอดมินเท่านั้นที่เห็นแผงนี้)
      key: 'icspw', label: 'รหัสลูกค้า ICS', group: 'คุณภาพ & ISO'
    },
    {
      key: 'qms_context_risk', label: 'QMS บริบทองค์กร/ความเสี่ยง', group: 'คุณภาพ & ISO',
      tabs: [
        { id: 'overview',     label: 'ภาพรวม' },
        { id: 'context',      label: 'บริบทขององค์กร' },
        { id: 'stakeholders', label: 'ผู้มีส่วนได้ส่วนเสีย' },
        { id: 'risk',         label: 'ความเสี่ยงและโอกาส' }
      ]
    },
    {
      key: 'baking', label: '🌡️ ใบรายงานการ Baking ประจำวัน', group: 'สายการผลิต',
      tabs: [
        { id: 'run',  label: 'รออบ / ชุดอบ' },
        { id: 'hist', label: 'ประวัติ / พิมพ์ PR-008 / Baking Tag' }
      ]
    },
    {
      key: 'production_order', label: 'ใบสั่งผลิต', group: 'สายการผลิต', poCancelApprovable: true,
      tabs: [
        { id: 'orders', label: 'รายการใบสั่งผลิต' },
        { id: 'create', label: 'สร้างใบสั่งผลิต' }
      ]
    },
    {
      key: 'plating_v4', label: 'B1 — Barrel 1', group: 'สายการผลิต', nobillApprovable: true, manualDoseApprovable: true, poAckApprovable: true,
      tabs: [
        { id: 'entry',    label: 'กรอกรายรอบ' },
        { id: 'summary',  label: 'สรุปวันนี้' },
        { id: 'history',  label: 'ประวัติ' },
        { id: 'chart',    label: 'กราฟ' },
        { id: 'chem',     label: 'เคมี' },
        { id: 'thick',    label: 'ความหนา' },
        { id: 'job',      label: 'งาน' },
        { id: 'qa',       label: 'บันทึกผล' },
        { id: 'qc100',    label: 'QC 100%' },
        { id: 'mcheck',   label: 'ตรวจเครื่องจักร' },
        { id: 'settings', label: 'ตั้งค่า' }
      ]
    },
    {
      key: 'plating_v5_b2', label: 'B2 — Barrel 2', group: 'สายการผลิต', nobillApprovable: true, manualDoseApprovable: true, poAckApprovable: true,
      tabs: [
        { id: 'entry',    label: 'กรอกรายรอบ' },
        { id: 'summary',  label: 'สรุปวันนี้' },
        { id: 'history',  label: 'ประวัติ' },
        { id: 'chart',    label: 'กราฟ' },
        { id: 'chem',     label: 'เคมี' },
        { id: 'thick',    label: 'ความหนา' },
        { id: 'qa',       label: 'บันทึกผล' },
        { id: 'job',      label: 'งาน' },
        { id: 'qc100',    label: 'QC 100%' },
        { id: 'mcheck',   label: 'ตรวจเครื่องจักร' },
        { id: 'settings', label: 'ตั้งค่า' }
      ]
    },
    {
      key: 'plating_v6_r1', label: 'R1 — Rack 1', group: 'สายการผลิต', nobillApprovable: true, manualDoseApprovable: true, poAckApprovable: true,
      tabs: [
        { id: 'entry',    label: 'กรอกรายรอบ' },
        { id: 'summary',  label: 'สรุปวันนี้' },
        { id: 'history',  label: 'ประวัติ' },
        { id: 'chart',    label: 'กราฟ' },
        { id: 'chem',     label: 'เคมี' },
        { id: 'thick',    label: 'ความหนา' },
        { id: 'qa',       label: 'บันทึกผล' },
        { id: 'job',      label: 'งาน' },
        { id: 'qc100',    label: 'QC 100%' },
        { id: 'mcheck',   label: 'ตรวจเครื่องจักร' },
        { id: 'settings', label: 'ตั้งค่า' }
      ]
    },
    {
      key: 'apk_hr', label: 'APK HR', group: 'บุคคล',
      tabs: [
        { id: 'dashboard',  label: 'แดชบอร์ด' },
        { id: 'scan',       label: 'สแกนบัตร' },
        { id: 'schedule',   label: 'ตารางกะ' },
        { id: 'attendance', label: 'บันทึกเวลา' },
        { id: 'salary',     label: 'เงินเดือน' },
        { id: 'import',     label: 'นำเข้า ZKTeco' },
        { id: 'settings',   label: 'การตั้งค่า' }
      ]
    }
  ];

  var ROLE_LEVELS = ['none', 'viewer', 'operator', 'admin'];

  // คีย์ที่เก็บรายการแท็บที่อนุญาต ต่อระบบ — เก็บเป็น permissions[key + TABS_SUFFIX]
  // ถ้าไม่มีคีย์นี้ (undefined) = เห็นทุกแท็บ (ไม่จำกัด, ค่า default เดิม)
  var TABS_SUFFIX = '_tabs';

  // คีย์ boolean permission เสริม — สิทธิ์ "อนุมัติบันทึกแบบไม่ระบุบิล" เฉพาะระบบที่ nobillApprovable:true
  // (ตอนนี้คือ plating_v4/plating_v5_b2/plating_v6_r1) เก็บเป็น permissions[key + NOBILL_SUFFIX] = true
  // แยกจาก role หลัก เพื่อให้ตั้งสิทธิ์นี้ให้หัวหน้าไลน์ได้ โดยไม่ต้องยกสิทธิ์ "แอดมิน" เต็มระบบให้
  // ถ้าไม่มีคีย์นี้ (undefined) = อนุมัติไม่ได้ (ค่า default) — ยกเว้น role เป็น admin ซึ่งอนุมัติได้เสมอ
  var NOBILL_SUFFIX = '_nobill';

  // คีย์ boolean permission เสริม — สิทธิ์ "อนุมัติเติมเคมีด้วยมือ" เฉพาะระบบที่ manualDoseApprovable:true
  // (ตอนนี้คือ plating_v4/plating_v5_b2/plating_v6_r1) เก็บเป็น permissions[key + MANUALDOSE_SUFFIX] = true
  // แยกอิสระจาก NOBILL_SUFFIX — ตั้งแยกกันได้ตามหน้างานจริงของแต่ละคน
  // ถ้าไม่มีคีย์นี้ (undefined) = อนุมัติไม่ได้ (ค่า default) — ยกเว้น role เป็น admin ซึ่งอนุมัติได้เสมอ
  var MANUALDOSE_SUFFIX = '_manualdose';

  // คีย์ boolean permission เสริม — "ต้องรับทราบใบสั่งผลิต" เฉพาะระบบที่ poAckApprovable:true (plating_v4/v5_b2/v6_r1)
  // เก็บเป็น permissions[key + POACK_SUFFIX] = true — คนที่ติ๊กจะได้ป๊อปอัปบังคับรับทราบ (ใส่ชื่อ) + เตือนซ้ำทุก 30 นาที
  // ต่างจากสิทธิ์อื่น: role admin "ไม่ได้" รับสิทธิ์นี้อัตโนมัติ (เป็นหน้าที่ ไม่ใช่อำนาจ) — ต้องติ๊กรายคน
  // ไม่มีคีย์นี้ = ไม่ต้องรับทราบ (ดูใบสั่งผลิตผ่านแถบด้านบนได้อย่างเดียว) — ไม่ต้องใส่เลข PIN ในโค้ด
  var POACK_SUFFIX = '_poack';

  // คีย์ boolean permission เสริม — สิทธิ์ "ยกเลิก/หยุดการผลิต" ในหน้าใบสั่งผลิต (เฉพาะระบบที่ poCancelApprovable:true)
  // เก็บเป็น permissions[key + POCANCEL_SUFFIX] = true — role admin ทำได้อัตโนมัติ ส่วนอื่นต้องถูกติ๊กรายคน
  var POCANCEL_SUFFIX = '_pocancel';

  // คีย์ boolean permission เสริม — สิทธิ์ "แก้ไขรายการรับเข้า" เฉพาะระบบที่ editInApprovable:true (ตอนนี้คือ chem_master)
  // เก็บเป็น permissions[key + EDITIN_SUFFIX] = true — แยกอิสระจากสิทธิ์อื่นๆ ทำงานแบบเดียวกับ NOBILL_SUFFIX/MANUALDOSE_SUFFIX
  // ถ้าไม่มีคีย์นี้ (undefined) = แก้ไขไม่ได้ (ค่า default) — ยกเว้น role เป็น admin ซึ่งแก้ไขได้เสมอ
  var EDITIN_SUFFIX = '_editin';

  // คีย์ boolean permission เสริม — สิทธิ์ "ข้ามตรวจสอบคงเหลือ" เฉพาะระบบที่ stockOverrideApprovable:true (ตอนนี้คือ job_master)
  // ใช้ตอนแก้ไข/เคลียร์ยอดสต๊อกเก่าให้ตรงกับของจริง โดยไม่ต้องยกสิทธิ์ "แอดมิน" เต็มระบบให้
  // เก็บเป็น permissions[key + STOCKOVERRIDE_SUFFIX] = true — ทำงานแบบเดียวกับ NOBILL_SUFFIX ทุกประการ
  // ถ้าไม่มีคีย์นี้ (undefined) = ข้ามตรวจสอบไม่ได้ (ค่า default) — ยกเว้น role เป็น admin ซึ่งข้ามได้เสมอ
  var STOCKOVERRIDE_SUFFIX = '_stockoverride';

  function systemDef(systemKey) {
    for (var i = 0; i < SYSTEM_LIST.length; i++) {
      if (SYSTEM_LIST[i].key === systemKey) return SYSTEM_LIST[i];
    }
    return null;
  }

  // คืนค่า tabs ที่อนุญาตจริงสำหรับ role/permissions ที่กำหนด
  //   - admin                          → null (เห็นทุกแท็บ เสมอ)
  //   - ไม่มีคีย์ {systemKey}_tabs      → null (เห็นทุกแท็บ — ค่า default)
  //   - มีคีย์ {systemKey}_tabs เป็น array → คืน array นั้น (กรองให้เหลือ id ที่มีจริงในระบบ)
  function resolveTabs(systemKey, role, perms) {
    if (role === 'admin') return null;
    var def = systemDef(systemKey);
    var allowed = perms && perms[systemKey + TABS_SUFFIX];
    if (!Array.isArray(allowed)) return null; // ไม่ได้ตั้งค่า = เห็นหมด
    if (!def) return allowed;
    var validIds = def.tabs.map(function (t) { return t.id; });
    var filtered = allowed.filter(function (id) { return validIds.indexOf(id) !== -1; });
    return filtered;
  }

  // คืนค่า boolean ว่าสิทธิ์นี้อนุมัติ "บันทึกแบบไม่ระบุบิล" ของระบบนี้ได้หรือไม่
  //   - role === 'admin'                        → true เสมอ (แอดมินอนุมัติได้อยู่แล้วในตัว)
  //   - perms[{systemKey}_nobill] === true       → true (ติ๊กสิทธิ์เพิ่มให้จากหน้า auth_admin)
  //   - อื่นๆ (ไม่มีคีย์นี้ หรือ role ต่ำกว่า)      → false
  function canApproveNobill(systemKey, role, perms) {
    if (role === 'admin') return true;
    return !!(perms && perms[systemKey + NOBILL_SUFFIX] === true);
  }

  // คืนค่า boolean ว่าสิทธิ์นี้อนุมัติ "เติมเคมีด้วยมือ" ของระบบนี้ได้หรือไม่
  //   - role === 'admin'                            → true เสมอ (แอดมินอนุมัติได้อยู่แล้วในตัว)
  //   - perms[{systemKey}_manualdose] === true       → true (ติ๊กสิทธิ์เพิ่มให้จากหน้า auth_admin)
  //   - อื่นๆ (ไม่มีคีย์นี้ หรือ role ต่ำกว่า)          → false
  function canApproveManualDose(systemKey, role, perms) {
    if (role === 'admin') return true;
    return !!(perms && perms[systemKey + MANUALDOSE_SUFFIX] === true);
  }

  // คืนค่า boolean ว่าผู้ใช้นี้ "ต้องรับทราบใบสั่งผลิต" ของระบบนี้หรือไม่ (ติ๊กรายคนเท่านั้น — admin ไม่ได้อัตโนมัติ)
  function canCancelPO(systemKey, role, perms) {
    if (role === 'admin') return true;
    return !!(perms && perms[systemKey + POCANCEL_SUFFIX] === true);
  }

  function needsPoAck(systemKey, role, perms) {
    if (role === 'none') return false;
    return !!(perms && perms[systemKey + POACK_SUFFIX] === true);
  }

  // คืนค่า boolean ว่าสิทธิ์นี้แก้ไขรายการรับเข้าของระบบนี้ได้หรือไม่
  //   - role === 'admin'                        → true เสมอ (แอดมินแก้ไขได้อยู่แล้วในตัว)
  //   - perms[{systemKey}_editin] === true       → true (ติ๊กสิทธิ์เพิ่มให้จากหน้า auth_admin)
  //   - อื่นๆ (ไม่มีคีย์นี้ หรือ role ต่ำกว่า)      → false
  function canApproveEditIn(systemKey, role, perms) {
    if (role === 'admin') return true;
    return !!(perms && perms[systemKey + EDITIN_SUFFIX] === true);
  }

  // คืนค่า boolean ว่าสิทธิ์นี้ "ข้ามตรวจสอบคงเหลือ" (โหมดแก้ไขสต๊อกเก่า) ของระบบนี้ได้หรือไม่
  //   - role === 'admin'                              → true เสมอ (แอดมินข้ามได้อยู่แล้วในตัว)
  //   - perms[{systemKey}_stockoverride] === true      → true (ติ๊กสิทธิ์เพิ่มให้จากหน้า auth_admin)
  //   - อื่นๆ (ไม่มีคีย์นี้ หรือ role ต่ำกว่า)            → false
  function canApproveStockOverride(systemKey, role, perms) {
    if (role === 'admin') return true;
    return !!(perms && perms[systemKey + STOCKOVERRIDE_SUFFIX] === true);
  }

  // ── ดึงข้อมูลผู้ใช้ทั้งหมดจาก Firebase ──
  // คืนค่า { ok:true, users:{...} } หรือ { ok:false, error:'...' }
  function fetchUsers() {
    return global.getFbAuthToken().then(function (token) {
      return fetch(AUTH_PATH + '?auth=' + token, { cache: 'no-store' });
    })
      .then(function (res) {
        if (!res.ok) return { ok: false, error: 'HTTP ' + res.status };
        return res.json().then(function (data) {
          var users = (data && data.users && typeof data.users === 'object') ? data.users : {};
          return { ok: true, users: users };
        });
      })
      .catch(function (e) {
        return { ok: false, error: (e && e.message) ? e.message : String(e) };
      });
  }

  // ── บันทึกข้อมูลผู้ใช้ทั้งหมดกลับไป Firebase ──
  function saveUsers(users) {
    return global.getFbAuthToken().then(function (token) {
      return fetch(AUTH_PATH + '?auth=' + token, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ users: users, savedAt: new Date().toISOString() })
      });
    })
      .then(function (res) {
        if (!res.ok) return { ok: false, error: 'HTTP ' + res.status };
        return { ok: true };
      })
      .catch(function (e) {
        return { ok: false, error: (e && e.message) ? e.message : String(e) };
      });
  }

  // ── เข้าสู่ระบบด้วย PIN สำหรับระบบที่กำหนด (SYSTEM_KEY) ──
  // คืนค่า:
  //   { ok:true,  role:'admin'|'operator'|'viewer', tabs: null|string[], user:{pin,name,permissions} }
  //   { ok:false, reason:'invalid_pin'|'no_access'|'connection_error', error?:'...' }
  function login(pin, systemKey) {
    pin = String(pin || '').trim();
    return fetchUsers().then(function (result) {
      if (!result.ok) {
        return { ok: false, reason: 'connection_error', error: result.error };
      }
      var user = result.users[pin];
      if (!user) {
        return { ok: false, reason: 'invalid_pin' };
      }
      var perms = user.permissions || {};
      var role = perms[systemKey] || 'none';
      if (role === 'none') {
        return { ok: false, reason: 'no_access' };
      }
      return {
        ok: true,
        role: role,
        tabs: resolveTabs(systemKey, role, perms),
        nobillApprove: canApproveNobill(systemKey, role, perms),
        manualDoseApprove: canApproveManualDose(systemKey, role, perms),
        poAck: needsPoAck(systemKey, role, perms),
        editInApprove: canApproveEditIn(systemKey, role, perms),
        stockOverrideApprove: canApproveStockOverride(systemKey, role, perms),
        user: { pin: pin, name: user.name || '', permissions: perms, signature: user.signature || null }
      };
    });
  }

  // ── ตรวจว่า PIN นี้มีสิทธิ์เข้าหน้าจัดการผู้ใช้ (auth_admin) หรือไม่ ──
  // คืนค่า boolean (ผ่าน Promise)
  function isAuthAdmin(pin) {
    pin = String(pin || '').trim();
    return fetchUsers().then(function (result) {
      if (!result.ok) return false;
      var user = result.users[pin];
      if (!user) return false;
      var perms = user.permissions || {};
      return perms.auth_admin === 'admin';
    });
  }

  global.CentralAuth = {
    SYSTEM_LIST: SYSTEM_LIST,
    ROLE_LEVELS: ROLE_LEVELS,
    TABS_SUFFIX: TABS_SUFFIX,
    NOBILL_SUFFIX: NOBILL_SUFFIX,
    MANUALDOSE_SUFFIX: MANUALDOSE_SUFFIX,
    POACK_SUFFIX: POACK_SUFFIX,
    POCANCEL_SUFFIX: POCANCEL_SUFFIX,
    EDITIN_SUFFIX: EDITIN_SUFFIX,
    STOCKOVERRIDE_SUFFIX: STOCKOVERRIDE_SUFFIX,
    fetchUsers: fetchUsers,
    saveUsers: saveUsers,
    login: login,
    isAuthAdmin: isAuthAdmin,
    resolveTabs: resolveTabs,
    canApproveNobill: canApproveNobill,
    canApproveManualDose: canApproveManualDose,
    needsPoAck: needsPoAck,
    canCancelPO: canCancelPO,
    canApproveEditIn: canApproveEditIn,
    canApproveStockOverride: canApproveStockOverride
  };

})(window);
