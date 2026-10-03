import { Document, Page, Text, View, StyleSheet, renderToBuffer } from '@react-pdf/renderer';
import { sha256 } from '../render';

// =============================================================================
// SevaPremi Saathi Fellowship — Certificate of Completion
//
// Generated once on mentor sign-off. Stored as
// `documents/saathi/<app_id>/certificate.pdf` (private, signed-URL only).
// Hashed (SHA-256) for tamper detection — the hash is also surfaced on the
// public verification page so any reader can compare.
//
// Layout: A4 landscape, formal certificate composition.
// Brand: SevaPremi visible mark. Legal entity attribution = 10xGrowth.
// =============================================================================

export type CompletionCertificateProps = {
  certificateId: string; // e.g. SP-2026-A4F2C9
  legalFullName: string;
  localityText: string;
  approvedDurationMonths: number;
  hoursLogged: number;
  mentorName: string;
  completionApprovedAtIso: string;
  appUrl: string; // base URL for the verify path (e.g. https://sevapremi.in)
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 40,
    paddingBottom: 40,
    paddingHorizontal: 56,
    fontFamily: 'Helvetica',
    fontSize: 12,
    color: '#1f2937',
    lineHeight: 1.55,
  },
  border: {
    flexGrow: 1,
    borderWidth: 2,
    borderColor: '#1e1b4b',
    borderRadius: 6,
    padding: 36,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  brand: {
    fontSize: 22,
    fontFamily: 'Helvetica-Bold',
    color: '#1e1b4b',
    letterSpacing: 2,
  },
  brandLine: {
    fontSize: 9,
    color: '#6b7280',
    marginTop: 4,
    letterSpacing: 1,
  },
  divider: {
    width: 60,
    height: 2,
    backgroundColor: '#4f46e5',
    marginVertical: 16,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Helvetica-Bold',
    color: '#111827',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    color: '#4f46e5',
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 24,
    textAlign: 'center',
  },
  awardedTo: {
    fontSize: 11,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 6,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  recipientName: {
    fontSize: 32,
    fontFamily: 'Helvetica-Bold',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 6,
  },
  recipientLocality: {
    fontSize: 12,
    color: '#374151',
    textAlign: 'center',
    marginBottom: 18,
  },
  citation: {
    fontSize: 12,
    textAlign: 'center',
    paddingHorizontal: 36,
    marginBottom: 24,
    lineHeight: 1.65,
  },
  termsBlock: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 36,
    marginVertical: 12,
  },
  termCol: {
    alignItems: 'center',
  },
  termLabel: {
    fontSize: 9,
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  termValue: {
    fontSize: 14,
    fontFamily: 'Helvetica-Bold',
    color: '#1e1b4b',
  },
  signatureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 28,
    paddingHorizontal: 24,
  },
  signatureBlock: {
    alignItems: 'center',
    minWidth: 220,
  },
  signatureScript: {
    fontSize: 18,
    fontFamily: 'Helvetica-Oblique',
    color: '#1e1b4b',
    marginBottom: 4,
  },
  signatureRule: {
    width: 180,
    height: 1,
    backgroundColor: '#9ca3af',
    marginVertical: 6,
  },
  signatureLabel: {
    fontSize: 10,
    color: '#374151',
    textAlign: 'center',
  },
  signatureLabelBold: {
    fontSize: 10,
    color: '#111827',
    fontFamily: 'Helvetica-Bold',
    textAlign: 'center',
  },
  certIdBlock: {
    alignItems: 'center',
    minWidth: 220,
  },
  certIdHeading: {
    fontSize: 9,
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  certId: {
    fontSize: 14,
    fontFamily: 'Courier-Bold',
    color: '#111827',
    letterSpacing: 1,
  },
  verifyText: {
    fontSize: 8,
    color: '#6b7280',
    marginTop: 4,
    textAlign: 'center',
  },
  footer: {
    position: 'absolute',
    bottom: 24,
    left: 56,
    right: 56,
    textAlign: 'center',
    fontSize: 8,
    color: '#9ca3af',
    paddingTop: 8,
  },
});

const fmtLong = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

export function CompletionCertificate(props: CompletionCertificateProps): React.ReactElement {
  const completionDate = fmtLong(props.completionApprovedAtIso);
  const verifyUrl = `${props.appUrl.replace(/\/$/, '')}/verify/saathi/${props.certificateId}`;

  return (
    <Document
      title={`Saathi Fellowship Certificate — ${props.legalFullName}`}
      author="SevaPremi (a brand of 10xGrowth)"
      subject="Saathi Fellowship Certificate of Completion"
      creator="SevaPremi"
      producer="SevaPremi"
    >
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.border}>
          <Text style={styles.brand}>SevaPremi</Text>
          <Text style={styles.brandLine}>SAATHI FELLOWSHIP</Text>

          <View style={styles.divider} />

          <Text style={styles.subtitle}>Certificate of Completion</Text>
          <Text style={styles.title}>This is to certify that</Text>

          <Text style={styles.awardedTo}>Awarded to</Text>
          <Text style={styles.recipientName}>{props.legalFullName}</Text>
          <Text style={styles.recipientLocality}>of {props.localityText}</Text>

          <Text style={styles.citation}>
            has successfully completed the SevaPremi Saathi Fellowship under the mentorship of{' '}
            {props.mentorName}, contributing meaningful work to the residents of their locality and
            earning the authorised Saathi badge through verified outcomes.
          </Text>

          <View style={styles.termsBlock}>
            <View style={styles.termCol}>
              <Text style={styles.termLabel}>Duration</Text>
              <Text style={styles.termValue}>
                {props.approvedDurationMonths}{' '}
                {props.approvedDurationMonths === 1 ? 'month' : 'months'}
              </Text>
            </View>
            <View style={styles.termCol}>
              <Text style={styles.termLabel}>Hours logged</Text>
              <Text style={styles.termValue}>{props.hoursLogged}</Text>
            </View>
            <View style={styles.termCol}>
              <Text style={styles.termLabel}>Completed on</Text>
              <Text style={styles.termValue}>{completionDate}</Text>
            </View>
          </View>

          <View style={styles.signatureRow}>
            <View style={styles.signatureBlock}>
              <Text style={styles.signatureScript}>Ajay Sanghani</Text>
              <View style={styles.signatureRule} />
              <Text style={styles.signatureLabelBold}>Ajay Sanghani</Text>
              <Text style={styles.signatureLabel}>Founder, 10xGrowth (Proprietorship)</Text>
            </View>

            <View style={styles.certIdBlock}>
              <Text style={styles.certIdHeading}>Certificate ID</Text>
              <Text style={styles.certId}>{props.certificateId}</Text>
              <Text style={styles.verifyText}>Verify at {verifyUrl}</Text>
            </View>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            SevaPremi is a brand of 10xGrowth — a registered proprietorship in India, proprietor:
            Ajay Sanghani.
          </Text>
        </View>
      </Page>
    </Document>
  );
}

export async function renderCompletionCertificate(
  props: CompletionCertificateProps,
): Promise<{ buffer: Buffer; sha256: string }> {
  const buffer = await renderToBuffer(<CompletionCertificate {...props} />);
  return { buffer, sha256: sha256(buffer) };
}
