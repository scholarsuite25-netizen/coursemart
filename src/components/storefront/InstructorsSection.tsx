import { ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  INSTRUCTOR_BABATUNDE,
  INSTRUCTOR_CHIOMA,
  INSTRUCTOR_OMOTOSO,
} from '../../data/realWealthContent';
import { DwcBadge } from '../common/DwcBadge';
import { DwcCard } from '../common/DwcCard';

interface InstructorCardProfile {
  id: string;
  name: string;
  credential: string;
  bio: string;
  avatar: string;
  profileRoute: string;
  profileLabel: string;
  badgeLabel?: string;
}

const DWC_INSTRUCTORS: InstructorCardProfile[] = [
  {
    id: INSTRUCTOR_OMOTOSO.id,
    name: INSTRUCTOR_OMOTOSO.name,
    credential: 'FCIA, MILR, M.Sc. (Social Work), PGD (Mass Comm), B.A. (English), MNIM · Lead Promoter, Digital Wealth Creators (DWC)',
    bio: 'Leads governance, enterprise strategy, and executive curriculum standards across Digital Wealth Creators (DWC).',
    avatar: INSTRUCTOR_OMOTOSO.avatar,
    profileRoute: '/promoter',
    profileLabel: 'View full profile',
    badgeLabel: 'Lead',
  },
  {
    id: INSTRUCTOR_BABATUNDE.id,
    name: INSTRUCTOR_BABATUNDE.name,
    credential: 'Senior AI Automation Engineer & Lead Growth Architect',
    bio: 'Architects AI-assisted web application workflows, Supabase RLS security labs, and Paystack deployment systems.',
    avatar: INSTRUCTOR_BABATUNDE.avatar,
    profileRoute: '/courses',
    profileLabel: 'View courses',
  },
  {
    id: INSTRUCTOR_CHIOMA.id,
    name: INSTRUCTOR_CHIOMA.name,
    credential: 'WhatsApp Commerce & Direct-Response Copywriting Specialist',
    bio: 'Teaches Nigerian and international creators how to turn messaging funnels and copy into repeatable sales.',
    avatar: INSTRUCTOR_CHIOMA.avatar,
    profileRoute: '/courses',
    profileLabel: 'View courses',
  },
  {
    id: 'inst-dwc-faculty',
    name: 'Digital Wealth Creators (DWC)',
    credential: 'Official DWC Curriculum & Engineering Faculty',
    bio: 'Maintains unified flat-rate training, verified certificates, and hands-on lab packs across the entire catalog.',
    avatar: '/images/dwc-logo.png',
    profileRoute: '/contact',
    profileLabel: 'Contact faculty',
  },
];

export function InstructorsSection() {
  const { navigate } = useStore();

  return (
    <section
      aria-labelledby="instructors-heading"
      className="max-w-[1440px] mx-auto px-4 lg:px-8 pt-10 pb-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
        <div>
          <h2 id="instructors-heading" className="dwc-h2">
            Meet your instructors
          </h2>
          <p className="dwc-body mt-1">
            Practitioners and curriculum leads behind Digital Wealth Creators (DWC).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {DWC_INSTRUCTORS.map((inst) => (
          <DwcCard key={inst.id} className="p-6 justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <img
                  src={inst.avatar}
                  alt={`${inst.name} portrait`}
                  width={64}
                  height={64}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  style={{ borderColor: 'var(--color-border)' }}
                  className="w-16 h-16 rounded-full object-cover border shrink-0"
                />
                {inst.badgeLabel && (
                  <DwcBadge variant="featured">{inst.badgeLabel}</DwcBadge>
                )}
              </div>

              <div>
                <h3 className="dwc-h4 leading-snug">{inst.name}</h3>
                <p
                  style={{ color: 'var(--color-text-primary)' }}
                  className="dwc-caption font-semibold mt-1"
                >
                  {inst.credential}
                </p>
                <p className="dwc-caption mt-2 line-clamp-3">{inst.bio}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate(inst.profileRoute)}
              className="dwc-btn-secondary w-full py-2 px-3 text-xs font-bold justify-between"
            >
              <span>{inst.profileLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </DwcCard>
        ))}
      </div>
    </section>
  );
}
