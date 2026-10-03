import { Document, Page, Text, View, StyleSheet, renderToBuffer } from '@react-pdf/renderer';
import { sha256 } from '../render';

// =============================================================================
// SevaPremi Saathi Fellowship — Offer Letter
//
// Lifecycle: rendered ONCE on approval, stored in `documents/saathi/<app_id>/
// offer-letter.pdf`, hashed (SHA-256) for tamper detection. Never regenerated
// for the same row — a typo means a fresh application supersedes the old one.
//
// Brand & legal: visible mark = SevaPremi. Legal entity = 10xGrowth (Ajay
// Sanghani, Proprietor). Both are stamped at the foot of every page. Language
// is fellowship-shaped, never employment.
// =============================================================================

export type OfferLetterProps = {
  applicationReference: string; // short ref, e.g. first 8 chars of app id
  legalFullName: string; // exactly as typed on the application
  localityText: string;
  approvedDurationMonths: number;
  approvedHoursPerWeek: number;
  mentorName: string;
  approvedAtIso: string; // server-side date of approval
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 56,
    paddingBottom: 72,
    paddingHorizontal: 56,
    fontFamily: 'Helvetica',
    fontSize: 11,
    color: '#1f2937',
    lineHeight: 1.55,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 28,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  brandStack: {
    flexDirection: 'column',
  },
  brand: {
    fontSize: 20,
    fontFamily: 'Helvetica-Bold',
    color: '#1e1b4b',
    letterSpacing: 1,
  },
  brandLine: {
    fontSize: 9,
    color: '#6b7280',
    marginTop: 2,
  },
  documentTitle: {
    fontSize: 11,
    color: '#4f46e5',
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    textAlign: 'right',
  },
  dateLine: {
    fontSize: 9,
    color: '#6b7280',
    textAlign: 'right',
    marginTop: 4,
  },
  refLine: {
    fontSize: 9,
    fontFamily: 'Helvetica',
    color: '#6b7280',
    marginBottom: 16,
  },
  recipientBlock: {
    marginBottom: 24,
  },
  recipientName: {
    fontSize: 13,
    fontFamily: 'Helvetica-Bold',
    color: '#111827',
  },
  recipientLocality: {
    fontSize: 11,
    color: '#374151',
    marginTop: 2,
  },
  h1: {
    fontSize: 16,
    fontFamily: 'Helvetica-Bold',
    color: '#111827',
    marginBottom: 16,
  },
  paragraph: {
    marginBottom: 12,
    textAlign: 'justify',
  },
  termsTable: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginVertical: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
  },
  termCell: {
    width: '50%',
    paddingVertical: 4,
  },
  termLabel: {
    fontSize: 9,
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  termValue: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    color: '#111827',
    marginTop: 2,
  },
  signatureBlock: {
    marginTop: 36,
  },
  signatureLine: {
    fontSize: 16,
    fontFamily: 'Helvetica-Oblique',
    color: '#1e1b4b',
    marginBottom: 4,
  },
  signatureName: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    color: '#111827',
  },
  signatureRole: {
    fontSize: 10,
    color: '#374151',
  },
  watermark: {
    position: 'absolute',
    top: 320,
    left: 0,
    right: 0,
    textAlign: 'center',
    color: '#f3f4f6',
    fontSize: 64,
    fontFamily: 'Helvetica-Bold',
    transform: 'rotate(-30deg)',
    opacity: 0.4,
  },
  footer: {
    position: 'absolute',
    bottom: 32,
    left: 56,
    right: 56,
    textAlign: 'center',
    fontSize: 8,
    color: '#9ca3af',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 8,
    lineHeight: 1.5,
  },
});

const fmtDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

export function OfferLetter(props: OfferLetterProps): React.ReactElement {
  const dateStr = fmtDate(props.approvedAtIso);

  return (
    <Document
      title={`Saathi Fellowship Offer Letter — ${props.legalFullName}`}
      author="SevaPremi (a brand of 10xGrowth)"
      subject="Saathi Fellowship Offer Letter"
      creator="SevaPremi"
      producer="SevaPremi"
    >
      <Page size="A4" style={styles.page}>
        <Text style={styles.watermark} fixed>
          REFERENCE COPY
        </Text>

        <View style={styles.header}>
          <View style={styles.brandStack}>
            <Text style={styles.brand}>SevaPremi</Text>
            <Text style={styles.brandLine}>Saathi Fellowship</Text>
          </View>
          <View>
            <Text style={styles.documentTitle}>Offer Letter</Text>
            <Text style={styles.dateLine}>{dateStr}</Text>
          </View>
        </View>

        <Text style={styles.refLine}>
          Reference: SP-APP-{props.applicationReference.toUpperCase()}
        </Text>

        <View style={styles.recipientBlock}>
          <Text style={styles.recipientName}>{props.legalFullName}</Text>
          <Text style={styles.recipientLocality}>{props.localityText}</Text>
        </View>

        <Text style={styles.h1}>SevaPremi Saathi Fellowship — Offer of Admission</Text>

        <Text style={styles.paragraph}>Dear {props.legalFullName},</Text>

        <Text style={styles.paragraph}>
          Congratulations. Following review of your application, we are pleased to offer you a place
          in the SevaPremi Saathi Fellowship. Your fellowship begins from the date of this letter
          and runs for the duration set out below.
        </Text>

        <View style={styles.termsTable}>
          <View style={styles.termCell}>
            <Text style={styles.termLabel}>Duration</Text>
            <Text style={styles.termValue}>
              {props.approvedDurationMonths}{' '}
              {props.approvedDurationMonths === 1 ? 'month' : 'months'}
            </Text>
          </View>
          <View style={styles.termCell}>
            <Text style={styles.termLabel}>Time commitment</Text>
            <Text style={styles.termValue}>{props.approvedHoursPerWeek} hours / week</Text>
          </View>
          <View style={styles.termCell}>
            <Text style={styles.termLabel}>Mentor</Text>
            <Text style={styles.termValue}>{props.mentorName}</Text>
          </View>
          <View style={styles.termCell}>
            <Text style={styles.termLabel}>Locality of work</Text>
            <Text style={styles.termValue}>{props.localityText}</Text>
          </View>
        </View>

        <Text style={styles.paragraph}>
          The Saathi Fellowship is a structured fellowship, not an offer of employment. There is no
          salary, no employer–employee relationship, and no reporting hierarchy. A fellowship
          stipend tied to verified outcomes — problem verifications, missions anchored, stakeholders
          activated, members enrolled — is paid on the schedule published in the SevaPremi Saathi
          Handbook. Either side may end the fellowship at any time without penalty.
        </Text>

        <Text style={styles.paragraph}>
          Your fellowship mentor is {props.mentorName}. The mentor is a guide, not a manager: you
          remain independent in your locality. Your mentor will review your work at completion and
          is the only person authorised to issue your completion certificate.
        </Text>

        <Text style={styles.paragraph}>
          By accepting this offer you reaffirm the SevaPremi Charter: problem-resolution over
          posting, outcomes over recruitment (the anti-MLM rule — a Saathi receives nothing
          financial for recruiting another Saathi), no active electoral or political-party role
          within the last five years, and a duty of care to the residents of your locality.
        </Text>

        <Text style={styles.paragraph}>
          On successful completion of your fellowship, you will receive the authorised Saathi badge
          for your area, a digitally verifiable Certificate of Completion, and a public track record
          of your work. A copy of this offer letter will remain in your dashboard for your records.
        </Text>

        <View style={styles.signatureBlock}>
          <Text style={styles.signatureLine}>Ajay Sanghani</Text>
          <Text style={styles.signatureName}>Ajay Sanghani</Text>
          <Text style={styles.signatureRole}>Founder, 10xGrowth (Proprietorship)</Text>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            SevaPremi is a brand of 10xGrowth — a registered proprietorship in India, proprietor:
            Ajay Sanghani.
          </Text>
          <Text>
            This letter is generated electronically. Verify by retrieving it from your SevaPremi
            dashboard.
          </Text>
        </View>
      </Page>
    </Document>
  );
}

// -----------------------------------------------------------------------------
// renderOfferLetter — public API. Returns { buffer, sha256 }.
// Callers (the approve Server Action) upload the buffer to the `documents`
// bucket and persist the sha so any later byte-level change is detectable.
// -----------------------------------------------------------------------------
export async function renderOfferLetter(
  props: OfferLetterProps,
): Promise<{ buffer: Buffer; sha256: string }> {
  const buffer = await renderToBuffer(<OfferLetter {...props} />);
  return { buffer, sha256: sha256(buffer) };
}
