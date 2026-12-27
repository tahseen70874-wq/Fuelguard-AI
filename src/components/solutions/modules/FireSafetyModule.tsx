import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Phone } from 'lucide-react';
import {
  computeExtinguisherStatus,
  type FireExtinguisherRecord,
  type SafetyChecklistItem,
} from '../../../utils/aiSolutionsLogic';
import {
  DEMO_TODAY_ISO,
  SAMPLE_EMERGENCY_CONTACTS,
  SAMPLE_EXTINGUISHERS,
  SAMPLE_SAFETY_CHECKLIST,
} from '../../../utils/aiSolutionsData';
import { fetchOperationalRecords, saveOperationalRecord } from '../../../lib/recordsStore';
import {
  KpiCard,
  ModuleSectionCard,
  PersistenceNotice,
  StatusBadge,
} from '../ModulePrimitives';

export function FireSafetyModule() {
  const [checklist, setChecklist] = useState<SafetyChecklistItem[]>([...SAMPLE_SAFETY_CHECKLIST]);
  const [extinguishers, setExtinguishers] = useState<FireExtinguisherRecord[]>([...SAMPLE_EXTINGUISHERS]);
  const [contacts, setContacts] = useState([...SAMPLE_EMERGENCY_CONTACTS]);
  const [contactsFromDb, setContactsFromDb] = useState(false);
  const [extFilter, setExtFilter] = useState<'All' | 'Expired' | 'Expiring Soon' | 'Valid'>('All');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [unitCode, setUnitCode] = useState('');
  const [location, setLocation] = useState('');
  const [type, setType] = useState<FireExtinguisherRecord['type']>('Dry Powder (ABC)');
  const [expiryDate, setExpiryDate] = useState('2027-06-30');

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchOperationalRecords<{
        id: string;
        item_name: string;
        category: SafetyChecklistItem['category'];
        status: 'Pass' | 'Attention' | 'Fail';
        inspector_name: string;
      }>('safety_inspections', 'inspection_date'),
      fetchOperationalRecords<{
        id: string;
        unit_code: string;
        location: string;
        extinguisher_type: FireExtinguisherRecord['type'];
        last_checked_date: string;
        expiry_date: string;
      }>('fire_extinguishers', 'expiry_date'),
      fetchOperationalRecords<{
        label: string;
        phone_number: string;
        note: string | null;
        sort_order: number;
      }>('emergency_contacts', 'sort_order'),
    ]).then(([inspRes, extRes, contactRes]) => {
      if (!active) return;

      if (inspRes.fromSupabase && inspRes.rows) {
        const latestByItem = new Map<string, SafetyChecklistItem>();
        for (const r of inspRes.rows) {
          if (latestByItem.has(r.item_name)) continue;
          latestByItem.set(r.item_name, {
            id: r.id,
            item: r.item_name,
            category: r.category,
            checked: r.status === 'Pass',
            lastCheckedBy: r.inspector_name,
          });
        }
        if (latestByItem.size > 0) {
          setChecklist(Array.from(latestByItem.values()));
        }
      }

      if (extRes.fromSupabase && extRes.rows) {
        setExtinguishers(
          extRes.rows.map((r) => ({
            id: r.id,
            unitCode: r.unit_code,
            location: r.location,
            type: r.extinguisher_type,
            lastCheckedDate: r.last_checked_date,
            expiryDate: r.expiry_date,
          })),
        );
      }

      if (contactRes.fromSupabase && contactRes.rows) {
        setContacts(
          [...contactRes.rows]
            .sort((a, b) => Number(a.sort_order) - Number(b.sort_order))
            .map((c) => ({
              label: c.label,
              number: c.phone_number,
              note: c.note ?? '',
            })),
        );
        setContactsFromDb(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const computedExt = useMemo(
    () => extinguishers.map((u) => computeExtinguisherStatus(u, DEMO_TODAY_ISO)),
    [extinguishers],
  );
  const filteredExt = computedExt.filter((u) => extFilter === 'All' || u.status === extFilter);
  const completedChecks = checklist.filter((c) => c.checked).length;
  const expiredCount = computedExt.filter((u) => u.status === 'Expired').length;
  const expiringSoon = computedExt.filter((u) => u.status === 'Expiring Soon').length;

  const toggleItem = async (id: string) => {
    let target: SafetyChecklistItem | null = null;
    setChecklist((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        target = { ...item, checked: !item.checked };
        return target;
      }),
    );
    if (target) {
      const updated = target as SafetyChecklistItem;
      const res = await saveOperationalRecord('safety_inspections', {
        inspection_date: DEMO_TODAY_ISO,
        item_name: updated.item,
        category: updated.category,
        status: updated.checked ? 'Pass' : 'Attention',
        inspector_name: updated.lastCheckedBy,
      });
      setSaveMessage(res.message);
    }
  };

  const handleAddExtinguisher = async (e: FormEvent) => {
    e.preventDefault();
    if (!unitCode.trim() || !location.trim()) {
      setSaveMessage('Enter unit code and station location.');
      return;
    }
    const entry: FireExtinguisherRecord = {
      id: `EX-${extinguishers.length + 1}`,
      unitCode: unitCode.trim().toUpperCase(),
      location: location.trim(),
      type,
      lastCheckedDate: DEMO_TODAY_ISO,
      expiryDate,
    };
    setExtinguishers((prev) => [entry, ...prev]);
    const res = await saveOperationalRecord('fire_extinguishers', {
      unit_code: entry.unitCode,
      location: entry.location,
      extinguisher_type: entry.type,
      last_checked_date: entry.lastCheckedDate,
      expiry_date: entry.expiryDate,
    });
    setSaveMessage(res.message);
    setUnitCode('');
    setLocation('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[26px] font-bold tracking-[-0.025em] text-[#0B1F3A]">
          10 · Fire &amp; Safety Management
        </h1>
        <p className="mt-1 text-[14px] text-slate-600">
          Maintain daily safety inspection checklists, fire extinguisher expiry reminders, equipment checks, and emergency contact details.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard label="Checklist Completion" value={`${completedChecks} / ${checklist.length}`} hint="Current shift readiness" tone={completedChecks === checklist.length ? 'emerald' : 'amber'} />
        <KpiCard label="Expired Extinguishers" value={String(expiredCount)} hint="Immediate refill / replacement" tone={expiredCount > 0 ? 'red' : 'emerald'} />
        <KpiCard label="Expiring Within 30 Days" value={String(expiringSoon)} hint="Upcoming service reminders" tone={expiringSoon > 0 ? 'amber' : 'emerald'} />
      </div>

      <ModuleSectionCard title="Daily Safety Inspection Checklist" subtitle="Toggle items as physically verified during shift handover">
        <ul className="divide-y divide-slate-100">
          {checklist.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-4 py-3">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => toggleItem(item.id)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#047857]"
                />
                <span>
                  <span className={`block text-[14px] font-medium ${item.checked ? 'text-[#0B1F3A]' : 'text-slate-800'}`}>
                    {item.item}
                  </span>
                  <span className="text-[12px] text-slate-500">
                    {item.category} · Last checked by {item.lastCheckedBy}
                  </span>
                </span>
              </label>
              <StatusBadge label={item.checked ? 'Pass' : 'Pending'} tone={item.checked ? 'ok' : 'warn'} />
            </li>
          ))}
        </ul>
        <PersistenceNotice lastMessage={saveMessage} />
      </ModuleSectionCard>

      <ModuleSectionCard
        title="Fire Extinguisher Expiry Tracker"
        subtitle="Add units and track upcoming expiry reminders"
        rightSlot={
          <select aria-label="Filter extinguisher status" value={extFilter} onChange={(e) => setExtFilter(e.target.value as typeof extFilter)} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[12.5px]">
            <option value="All">All Statuses</option>
            <option value="Expired">Expired</option>
            <option value="Expiring Soon">Expiring Soon</option>
            <option value="Valid">Valid</option>
          </select>
        }
      >
        <form onSubmit={handleAddExtinguisher} className="mb-5 grid grid-cols-1 gap-3 border-b border-slate-100 pb-5 sm:grid-cols-2 lg:grid-cols-5">
          <input type="text" value={unitCode} onChange={(e) => setUnitCode(e.target.value)} placeholder="Unit code (e.g. FE-BAY-03)" aria-label="Unit code" className="rounded-md border border-slate-300 px-3 py-2 text-[13px]" />
          <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" aria-label="Location" className="rounded-md border border-slate-300 px-3 py-2 text-[13px]" />
          <select value={type} onChange={(e) => setType(e.target.value as FireExtinguisherRecord['type'])} aria-label="Extinguisher type" className="rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px]">
            <option>Dry Powder (ABC)</option>
            <option>CO₂</option>
            <option>Foam</option>
          </select>
          <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} aria-label="Expiry date" className="rounded-md border border-slate-300 px-3 py-2 text-[13px]" />
          <button type="submit" className="cursor-pointer rounded-md bg-[#047857] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#065f46]">
            Add Unit
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-200 text-[11.5px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-2.5 pr-3">Unit Code</th>
                <th className="py-2.5 pr-3">Location</th>
                <th className="py-2.5 pr-3">Type</th>
                <th className="py-2.5 pr-3">Expiry Date</th>
                <th className="py-2.5 pr-3 text-right">Days Left</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {filteredExt.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3 font-semibold text-[#0B1F3A]">{u.unitCode}</td>
                  <td className="py-2.5 pr-3">{u.location}</td>
                  <td className="py-2.5 pr-3">{u.type}</td>
                  <td className="py-2.5 pr-3">{u.expiryDate}</td>
                  <td className="py-2.5 pr-3 text-right">
                    {u.daysToExpiry < 0 ? `${Math.abs(u.daysToExpiry)}d expired` : `${u.daysToExpiry}d`}
                  </td>
                  <td className="py-2.5">
                    <StatusBadge label={u.status} tone={u.status === 'Expired' ? 'alert' : u.status === 'Expiring Soon' ? 'warn' : 'ok'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ModuleSectionCard>

      <ModuleSectionCard
        title="Emergency Contact Directory"
        subtitle={
          contactsFromDb
            ? 'Loaded from Supabase station records'
            : 'Sample / placeholder numbers — replace with verified local station contacts before live deployment'
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {contacts.map((c) => (
            <article key={c.label} className="flex items-start gap-3 rounded-md border border-slate-200 bg-[#F8FAFC] p-4">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
              <div>
                <h3 className="text-[14px] font-semibold text-[#0B1F3A]">{c.label}</h3>
                <p className="mt-0.5 text-[14px] font-bold text-[#047857] tabular-nums">{c.number}</p>
                <p className="mt-0.5 text-[12px] text-slate-500">{c.note}</p>
              </div>
            </article>
          ))}
        </div>
      </ModuleSectionCard>
    </div>
  );
}
