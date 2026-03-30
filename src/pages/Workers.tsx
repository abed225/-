import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, addDoc, serverTimestamp, orderBy, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useForm } from 'react-hook-form';
import { UserCog, Plus, Clock, Edit, Trash2, Save, X, FileText, Printer, Users } from 'lucide-react';

export default function Workers() {
  const [workers, setWorkers] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('logs');
  
  const [editingLog, setEditingLog] = useState<string | null>(null);
  const [editingWorker, setEditingWorker] = useState<string | null>(null);
  const [editingReport, setEditingReport] = useState<string | null>(null);
  const [showAddWorker, setShowAddWorker] = useState(false);

  const { register: registerWorker, handleSubmit: handleSubmitWorker, reset: resetWorker } = useForm();
  const { register: registerEditWorker, handleSubmit: handleSubmitEditWorker, reset: resetEditWorker } = useForm();
  
  const { register: registerLog, handleSubmit: handleSubmitLog, reset: resetLog, watch } = useForm();
  const { register: registerEdit, handleSubmit: handleSubmitEdit, reset: resetEdit } = useForm();
  
  const { register: registerReport, handleSubmit: handleSubmitReport, reset: resetReport } = useForm();
  const { register: registerEditReport, handleSubmit: handleSubmitEditReport, reset: resetEditReport } = useForm();

  const logType = watch('type');

  useEffect(() => {
    const unsubWorkers = onSnapshot(query(collection(db, 'workers')), (snapshot) => {
      setWorkers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsubLogs = onSnapshot(query(collection(db, 'worker_logs'), orderBy('timestamp', 'desc')), (snapshot) => {
      setLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsubReports = onSnapshot(query(collection(db, 'weekly_reports'), orderBy('createdAt', 'desc')), (snapshot) => {
      setReports(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => { unsubWorkers(); unsubLogs(); unsubReports(); };
  }, []);

  // --- Workers ---
  const handleAddWorker = async (data: any) => {
    try {
      await addDoc(collection(db, 'workers'), { ...data, createdAt: serverTimestamp() });
      resetWorker();
      setShowAddWorker(false);
      alert('تم إضافة الموظف بنجاح');
    } catch (error) {
      console.error('Error adding worker:', error);
    }
  };

  const handleDeleteWorker = async (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا الموظف؟')) {
      await deleteDoc(doc(db, 'workers', id));
    }
  };

  const startEditingWorker = (worker: any) => {
    setEditingWorker(worker.id);
    resetEditWorker({
      name: worker.name,
      phone: worker.phone,
      department: worker.department
    });
  };

  const handleEditWorker = async (data: any) => {
    if (!editingWorker) return;
    try {
      await updateDoc(doc(db, 'workers', editingWorker), { ...data });
      setEditingWorker(null);
    } catch (error) {
      console.error('Error updating worker:', error);
    }
  };

  // --- Logs ---
  const handleAddLog = async (data: any) => {
    try {
      const worker = workers.find(w => w.id === data.workerId);
      await addDoc(collection(db, 'worker_logs'), {
        ...data,
        workerName: worker?.name || 'غير معروف',
        timestamp: serverTimestamp(),
      });
      resetLog();
      alert('تم تسجيل الحركة بنجاح');
    } catch (error) {
      console.error('Error adding log:', error);
    }
  };

  const handleDeleteLog = async (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا السجل؟')) {
      await deleteDoc(doc(db, 'worker_logs', id));
    }
  };

  const startEditingLog = (log: any) => {
    setEditingLog(log.id);
    resetEdit({
      type: log.type,
      achievement: log.achievement || '',
      details: log.details || '',
      notes: log.notes || ''
    });
  };

  const handleEditLog = async (data: any) => {
    if (!editingLog) return;
    try {
      await updateDoc(doc(db, 'worker_logs', editingLog), { ...data });
      setEditingLog(null);
    } catch (error) {
      console.error('Error updating log:', error);
    }
  };

  // --- Weekly Reports ---
  const handleAddReport = async (data: any) => {
    try {
      const worker = workers.find(w => w.id === data.workerId);
      await addDoc(collection(db, 'weekly_reports'), {
        ...data,
        workerName: worker?.name || 'غير معروف',
        createdAt: serverTimestamp(),
      });
      resetReport();
      alert('تم إضافة التقرير بنجاح');
    } catch (error) {
      console.error('Error adding report:', error);
    }
  };

  const handleDeleteReport = async (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا التقرير؟')) {
      await deleteDoc(doc(db, 'weekly_reports', id));
    }
  };

  const startEditingReport = (report: any) => {
    setEditingReport(report.id);
    resetEditReport({
      title: report.title,
      content: report.content,
      notes: report.notes
    });
  };

  const handleEditReport = async (data: any) => {
    if (!editingReport) return;
    try {
      await updateDoc(doc(db, 'weekly_reports', editingReport), { ...data });
      setEditingReport(null);
    } catch (error) {
      console.error('Error updating report:', error);
    }
  };

  const printReport = (reportId: string) => {
    const reportElement = document.getElementById(`report-${reportId}`);
    if (reportElement) {
      reportElement.classList.add('print-card');
      window.print();
      reportElement.classList.remove('print-card');
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">شؤون العاملين 👥</h1>
          <p className="text-sm text-gray-500">إدارة الموظفين، الحركات، والتقارير الأسبوعية</p>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
          <button onClick={() => setActiveTab('logs')} className={`px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${activeTab === 'logs' ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>سجل الحركات</button>
          <button onClick={() => setActiveTab('workersList')} className={`px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${activeTab === 'workersList' ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>سجل الموظفين</button>
          <button onClick={() => setActiveTab('weeklyReports')} className={`px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${activeTab === 'weeklyReports' ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>التقارير الأسبوعية</button>
        </div>
      </div>

      {activeTab === 'workersList' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold flex items-center gap-2"><Users className="text-blue-600" /> سجل الموظفين</h2>
            <button onClick={() => setShowAddWorker(!showAddWorker)} className="bg-blue-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-blue-700 transition-colors flex items-center gap-2">
              {showAddWorker ? <X size={20} /> : <Plus size={20} />}
              {showAddWorker ? 'إلغاء' : 'إضافة موظف'}
            </button>
          </div>

          {showAddWorker && (
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 max-w-2xl mx-auto mb-6">
              <h3 className="text-lg font-bold mb-4">إضافة موظف جديد</h3>
              <form onSubmit={handleSubmitWorker(handleAddWorker)} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">الاسم الكامل</label>
                  <input {...registerWorker('name', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">رقم الجوال</label>
                  <input {...registerWorker('phone', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">القسم</label>
                  <select {...registerWorker('department', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none">
                    <option value="الشؤون الادارية">الشؤون الادارية</option>
                    <option value="الصيانة">الصيانة</option>
                  </select>
                </div>
                <div className="pt-4 flex justify-end">
                  <button type="submit" className="bg-blue-600 text-white px-8 py-2 rounded-xl font-bold hover:bg-blue-700 transition-colors flex items-center gap-2"><Save size={20} /> حفظ الموظف</button>
                </div>
              </form>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {workers.map(worker => (
              <div key={worker.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                {editingWorker === worker.id ? (
                  <form onSubmit={handleSubmitEditWorker(handleEditWorker)} className="space-y-3">
                    <input {...registerEditWorker('name')} placeholder="الاسم" className="w-full px-3 py-2 border rounded-lg text-sm" />
                    <input {...registerEditWorker('phone')} placeholder="الجوال" className="w-full px-3 py-2 border rounded-lg text-sm" />
                    <select {...registerEditWorker('department')} className="w-full px-3 py-2 border rounded-lg text-sm">
                      <option value="الشؤون الادارية">الشؤون الادارية</option>
                      <option value="الصيانة">الصيانة</option>
                    </select>
                    <div className="flex gap-2 justify-end mt-2">
                      <button type="button" onClick={() => setEditingWorker(null)} className="text-gray-500 hover:bg-gray-100 p-2 rounded-lg"><X size={18} /></button>
                      <button type="submit" className="text-green-600 hover:bg-green-50 p-2 rounded-lg"><Save size={18} /></button>
                    </div>
                  </form>
                ) : (
                  <div>
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">{worker.name}</h3>
                        <p className="text-sm text-gray-500">{worker.department}</p>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => startEditingWorker(worker)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"><Edit size={16} /></button>
                        <button onClick={() => handleDeleteWorker(worker.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={16} /></button>
                      </div>
                    </div>
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">الجوال:</span> {worker.phone}
                    </div>
                  </div>
                )}
              </div>
            ))}
            {workers.length === 0 && <p className="text-gray-500 col-span-full text-center py-8">لا يوجد موظفين مسجلين</p>}
          </div>
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white rounded-2xl p-6 shadow-sm border border-gray-100 h-fit">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2"><Clock className="text-blue-600" /> تسجيل حركة</h2>
            <form onSubmit={handleSubmitLog(handleAddLog)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الموظف</label>
                <select {...registerLog('workerId', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="">اختر الموظف...</option>
                  {workers.map(w => <option key={w.id} value={w.id}>{w.name} ({w.department})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">نوع الحركة</label>
                <select {...registerLog('type', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="حضور">حضور</option>
                  <option value="انصراف">انصراف</option>
                  <option value="غياب باذن مسبق">غياب بإذن مسبق</option>
                  <option value="غياب بدون اذن">غياب بدون إذن</option>
                </select>
              </div>
              
              {(logType === 'حضور' || logType === 'انصراف') && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">إنجاز العمل (اختياري)</label>
                    <input {...registerLog('achievement')} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" placeholder="عنوان الإنجاز..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">تفاصيل الإنجاز</label>
                    <textarea {...registerLog('details')} rows={2} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"></textarea>
                  </div>
                </>
              )}
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ملاحظات</label>
                <textarea {...registerLog('notes')} rows={2} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"></textarea>
              </div>
              
              <div className="pt-4">
                <button type="submit" className="w-full bg-blue-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-blue-700 transition-colors">تسجيل</button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="text-xl font-bold mb-6">سجل الحركات (إمكانية التعديل والحذف)</h2>
            <div className="space-y-4">
              {logs.map(log => (
                <div key={log.id} className="border border-gray-100 rounded-xl p-4 hover:bg-gray-50 transition-colors">
                  {editingLog === log.id ? (
                    <form onSubmit={handleSubmitEdit(handleEditLog)} className="space-y-3">
                      <div className="flex gap-2">
                        <select {...registerEdit('type')} className="flex-1 px-3 py-1 border rounded-lg text-sm">
                          <option value="حضور">حضور</option>
                          <option value="انصراف">انصراف</option>
                          <option value="غياب باذن مسبق">غياب بإذن مسبق</option>
                          <option value="غياب بدون اذن">غياب بدون إذن</option>
                        </select>
                        <input {...registerEdit('achievement')} placeholder="الإنجاز" className="flex-1 px-3 py-1 border rounded-lg text-sm" />
                      </div>
                      <div className="flex gap-2">
                        <input {...registerEdit('details')} placeholder="التفاصيل" className="flex-1 px-3 py-1 border rounded-lg text-sm" />
                        <input {...registerEdit('notes')} placeholder="ملاحظات" className="flex-1 px-3 py-1 border rounded-lg text-sm" />
                      </div>
                      <div className="flex gap-2 justify-end">
                        <button type="button" onClick={() => setEditingLog(null)} className="text-gray-500 hover:bg-gray-100 p-1 rounded"><X size={18} /></button>
                        <button type="submit" className="text-green-600 hover:bg-green-50 p-1 rounded"><Save size={18} /></button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-bold text-gray-900">{log.workerName}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                            log.type === 'حضور' ? 'bg-green-100 text-green-700' :
                            log.type === 'انصراف' ? 'bg-blue-100 text-blue-700' :
                            log.type === 'غياب باذن مسبق' ? 'bg-orange-100 text-orange-700' :
                            'bg-red-100 text-red-700'
                          }`}>{log.type}</span>
                        </div>
                        <div className="text-xs text-gray-500 mb-2">
                          {log.timestamp?.toDate ? log.timestamp.toDate().toLocaleString('ar-EG') : 'الآن'}
                        </div>
                        {log.achievement && <p className="text-sm text-gray-800 font-medium">الإنجاز: {log.achievement}</p>}
                        {log.details && <p className="text-sm text-gray-600">التفاصيل: {log.details}</p>}
                        {log.notes && <p className="text-sm text-gray-500 italic mt-1">ملاحظة: {log.notes}</p>}
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => startEditingLog(log)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="تعديل"><Edit size={16} /></button>
                        <button onClick={() => handleDeleteLog(log.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="حذف"><Trash2 size={16} /></button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {logs.length === 0 && <p className="text-center text-gray-500 py-8">لا توجد حركات مسجلة</p>}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'weeklyReports' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white rounded-2xl p-6 shadow-sm border border-gray-100 h-fit">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2"><FileText className="text-blue-600" /> إضافة تقرير أسبوعي</h2>
            <form onSubmit={handleSubmitReport(handleAddReport)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الموظف</label>
                <select {...registerReport('workerId', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="">اختر الموظف...</option>
                  {workers.map(w => <option key={w.id} value={w.id}>{w.name} ({w.department})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">عنوان التقرير (مثال: الأسبوع الأول من مارس)</label>
                <input {...registerReport('title', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">محتوى التقرير والإنجازات</label>
                <textarea {...registerReport('content', { required: true })} rows={4} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"></textarea>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ملاحظات إضافية</label>
                <textarea {...registerReport('notes')} rows={2} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"></textarea>
              </div>
              <div className="pt-4">
                <button type="submit" className="w-full bg-blue-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-blue-700 transition-colors">حفظ التقرير</button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-2 space-y-4">
            {reports.map(report => (
              <div id={`report-${report.id}`} key={report.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                {editingReport === report.id ? (
                  <form onSubmit={handleSubmitEditReport(handleEditReport)} className="space-y-3">
                    <input {...registerEditReport('title')} placeholder="عنوان التقرير" className="w-full px-3 py-2 border rounded-lg text-sm font-bold" />
                    <textarea {...registerEditReport('content')} placeholder="محتوى التقرير" rows={4} className="w-full px-3 py-2 border rounded-lg text-sm"></textarea>
                    <textarea {...registerEditReport('notes')} placeholder="ملاحظات" rows={2} className="w-full px-3 py-2 border rounded-lg text-sm"></textarea>
                    <div className="flex gap-2 justify-end mt-2">
                      <button type="button" onClick={() => setEditingReport(null)} className="text-gray-500 hover:bg-gray-100 p-2 rounded-lg"><X size={18} /></button>
                      <button type="submit" className="text-green-600 hover:bg-green-50 p-2 rounded-lg"><Save size={18} /></button>
                    </div>
                  </form>
                ) : (
                  <div>
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">{report.title}</h3>
                        <p className="text-sm text-blue-600 font-medium mt-1">الموظف: {report.workerName}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          تاريخ التقرير: {report.createdAt?.toDate ? report.createdAt.toDate().toLocaleDateString('ar-EG') : 'الآن'}
                        </p>
                      </div>
                      <div className="flex gap-1 no-print">
                        <button onClick={() => printReport(report.id)} className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors" title="طباعة"><Printer size={16} /></button>
                        <button onClick={() => startEditingReport(report)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="تعديل"><Edit size={16} /></button>
                        <button onClick={() => handleDeleteReport(report.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="حذف"><Trash2 size={16} /></button>
                      </div>
                    </div>
                    <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap mb-4">
                      {report.content}
                    </div>
                    {report.notes && (
                      <div className="bg-gray-50 p-3 rounded-xl text-sm text-gray-600 italic">
                        <span className="font-bold block mb-1">ملاحظات:</span>
                        {report.notes}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
            {reports.length === 0 && (
              <div className="bg-white rounded-2xl p-8 text-center border border-gray-100">
                <p className="text-gray-500">لا توجد تقارير أسبوعية مسجلة</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
