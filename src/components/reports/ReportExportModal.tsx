import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { ReportChecklist } from "@/components/reports/ReportChecklist";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Modal, ModalContent, ModalDescription, ModalFooter, ModalHeader, ModalTitle } from "@/components/ui/Modal";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { DEFAULT_SCHEDULE_REPORTS, REPORT_FORMAT_OPTIONS, REPORT_KEYS } from "@/config/reports";
import { useToast } from "@/context";
import { exportReports } from "@/lib/api/reports";
import { formatDateRangeLabel, type DateRangeValue } from "@/utils/dateRange";
import { saveBlob } from "@/utils/download";
import type { ReportFormat, ReportKey } from "@/types/reports";

interface ReportExportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  range: DateRangeValue;
}

/** Several reports in one file, for the dates on the page. */
export function ReportExportModal({ open, onOpenChange, range }: ReportExportModalProps) {
  const { toast } = useToast();
  const [reports, setReports] = useState<ReportKey[]>(DEFAULT_SCHEDULE_REPORTS);
  const [format, setFormat] = useState<ReportFormat>("pdf");
  const allPicked = reports.length === REPORT_KEYS.length;

  const download = useMutation({
    mutationFn: () => exportReports({ ...range, reports, format }),
    onSuccess: ({ blob, filename }) => {
      saveBlob(blob, filename);
      onOpenChange(false);
    },
    onError: (err: Error) => {
      toast({ title: "Couldn't create the file", description: err.message, tone: "danger" });
    },
  });

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent className="max-w-2xl">
        <ModalHeader>
          <ModalTitle>Export reports</ModalTitle>
          <ModalDescription>One file with a summary page and each report you tick, for {formatDateRangeLabel(range)}.</ModalDescription>
        </ModalHeader>
        <div className="space-y-4">
          <FormField
            label="Reports"
            aside={
              <Button type="button" variant="link" size="inline" onClick={() => setReports(allPicked ? [] : REPORT_KEYS)}>
                {allPicked ? "Clear all" : "Select all"}
              </Button>
            }
          >
            <ReportChecklist value={reports} onChange={setReports} />
          </FormField>
          <FormField label="File type" hint={format === "pdf" ? "Best for reading and printing." : "One sheet per report, with the full list of rows."}>
            <SegmentedControl ariaLabel="File type" options={REPORT_FORMAT_OPTIONS} value={format} onChange={setFormat} />
          </FormField>
        </div>
        <ModalFooter>
          <Button type="button" variant="secondary" size="md" disabled={download.isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" variant="primary" size="md" disabled={download.isPending || reports.length === 0} onClick={() => download.mutate()}>
            <Download className="h-4 w-4" />
            {download.isPending ? "Creating…" : "Download"}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
