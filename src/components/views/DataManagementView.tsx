import React, { useState } from 'react';
import {
  Committee,
  Meeting,
  Member,
  Contribution,
  WorkItem,
  Official,
  LiaisonStatement
} from '../../types';
import {
  Database,
  Upload,
  Download,
  RotateCcw,
  CheckCircle,
  AlertCircle,
  FileText,
  FileSpreadsheet
} from 'lucide-react';

interface DataManagementViewProps {
  committees: Committee[];
  meetings: Meeting[];
  members: Member[];
  contributions: Contribution[];
  workItems: WorkItem[];
  officials: Official[];
  liaisons: LiaisonStatement[];
  onImportData: (data: any) => void;
  onResetData: () => void;
}

export const DataManagementView: React.FC<DataManagementViewProps> = ({
  committees,
  meetings,
  members,
  contributions,
  workItems,
  officials,
  liaisons,
  onImportData,
  onResetData
}) => {
  const [importText, setImportText] = useState('');
  const [importStatus, setImportStatus] = useState<{ success?: boolean; message?: string } | null>(
    null
  );

  const handleJsonImport = () => {
    try {
      const parsed = JSON.parse(importText);
      onImportData(parsed);
      setImportStatus({
        success: true,
        message: 'Dataset imported successfully! Dashboard updated.'
      });
      setImportText('');
    } catch (e: any) {
      setImportStatus({
        success: false,
        message: `Import failed: ${e.message}. Please check JSON formatting.`
      });
    }
  };

  const handleExportFullJson = () => {
    const fullData = {
      committees,
      meetings,
      members,
      contributions,
      workItems,
      officials,
      liaisons
    };
    const blob = new Blob([JSON.stringify(fullData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `etsi-to-monitor-data-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);
        onImportData(parsed);
        setImportStatus({
          success: true,
          message: `Successfully loaded "${file.name}" with updated records!`
        });
      } catch (err: any) {
        setImportStatus({
          success: false,
          message: `Failed to parse file: ${err.message}`
        });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Intro Banner */}
      <div className="bg-white rounded-[8px] border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-blue-50 text-blue-700 rounded-[8px]">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Data Management & ETSI Portal Integration
            </h3>
            <p className="text-xs text-slate-500">
              Import, export, and customize dataset records for Meetings, Members, Contributions, Work Items, and Officials.
            </p>
          </div>
        </div>
      </div>

      {/* Dataset Statistics Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-4 rounded-[8px] border border-slate-200 text-center">
          <div className="text-xs text-slate-500 font-semibold uppercase">Committees</div>
          <div className="text-xl font-bold text-slate-900 mt-1">{committees.length}</div>
        </div>
        <div className="bg-white p-4 rounded-[8px] border border-slate-200 text-center">
          <div className="text-xs text-slate-500 font-semibold uppercase">Meetings</div>
          <div className="text-xl font-bold text-blue-700 mt-1">{meetings.length}</div>
        </div>
        <div className="bg-white p-4 rounded-[8px] border border-slate-200 text-center">
          <div className="text-xs text-slate-500 font-semibold uppercase">Members</div>
          <div className="text-xl font-bold text-emerald-700 mt-1">{members.length}</div>
        </div>
        <div className="bg-white p-4 rounded-[8px] border border-slate-200 text-center">
          <div className="text-xs text-slate-500 font-semibold uppercase">Contributions</div>
          <div className="text-xl font-bold text-purple-700 mt-1">{contributions.length}</div>
        </div>
        <div className="bg-white p-4 rounded-[8px] border border-slate-200 text-center">
          <div className="text-xs text-slate-500 font-semibold uppercase">Work Items</div>
          <div className="text-xl font-bold text-amber-700 mt-1">{workItems.length}</div>
        </div>
        <div className="bg-white p-4 rounded-[8px] border border-slate-200 text-center">
          <div className="text-xs text-slate-500 font-semibold uppercase">Officials</div>
          <div className="text-xl font-bold text-rose-700 mt-1">{officials.length}</div>
        </div>
      </div>

      {/* Import & Export Operations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Import Box */}
        <div className="bg-white rounded-[8px] border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 text-slate-900 font-bold">
            <Upload className="w-5 h-5 text-blue-700" />
            <h4 className="text-sm">Import Custom ETSI Data</h4>
          </div>
          <p className="text-xs text-slate-500">
            Upload a JSON file or paste structured data exported from the ETSI Portal or DSDB queries.
          </p>

          <div className="flex items-center space-x-3">
            <label className="cursor-pointer bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold px-4 py-2 rounded-lg border border-blue-200 flex items-center space-x-2 transition-colors">
              <Upload className="w-4 h-4" />
              <span>Choose JSON file</span>
              <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
            </label>
            <span className="text-xs text-slate-400">or paste JSON below</span>
          </div>

          <textarea
            rows={5}
            placeholder='Paste JSON with {"meetings": [...], "workItems": [...]}'
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            className="w-full text-xs font-mono p-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-slate-50"
          ></textarea>

          {importStatus && (
            <div
              className={`p-3 rounded-lg text-xs flex items-center space-x-2 ${
                importStatus.success
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {importStatus.success ? (
                <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              )}
              <span>{importStatus.message}</span>
            </div>
          )}

          <button
            onClick={handleJsonImport}
            disabled={!importText.trim()}
            className="px-4 py-2 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
          >
            Apply Pasted JSON
          </button>
        </div>

        {/* Export & Reset Box */}
        <div className="bg-white rounded-[8px] border border-slate-200 p-5 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-slate-900 font-bold">
              <Download className="w-5 h-5 text-emerald-700" />
              <h4 className="text-sm">Export & Backup</h4>
            </div>
            <p className="text-xs text-slate-500">
              Download the entire active dataset including all calculated metrics, work items, and committee rosters.
            </p>

            <button
              onClick={handleExportFullJson}
              className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg shadow-sm flex items-center justify-center space-x-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download Full Dataset (.JSON)</span>
            </button>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <div className="flex items-center space-x-2 text-slate-800 font-bold mb-2">
              <RotateCcw className="w-4 h-4 text-slate-500" />
              <h5 className="text-xs">Reset to Standard ETSI Demo Dataset</h5>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Restores the default demonstration records for TC CYBER, ISG F5G, and SDG OpenCAPIF across 2024-2026.
            </p>
            <button
              onClick={() => {
                if (window.confirm('Reset all modifications and restore original demo dataset?')) {
                  onResetData();
                  setImportStatus({ success: true, message: 'Dataset successfully reset to defaults.' });
                }
              }}
              className="py-2 px-3 border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
            >
              Restore Default Demo Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
