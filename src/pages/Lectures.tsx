import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, addDoc, serverTimestamp, orderBy, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useForm } from 'react-hook-form';
import { BookOpen, Plus, Users, Calendar, Building, Printer, FileSpreadsheet, Edit, Trash2, X, Save } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function Lectures() {
  const [lectures, setLectures] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('list');
  const [editingLecture, setEditingLecture] = useState<string | null>(null);
  
  const { register, handleSubmit, reset } = useForm();
  const { register: registerEdit, handleSubmit: handleSubmitEdit, reset: resetEdit } = useForm();

  useEffect(() => {
    const q = query(collection(db, 'lectures'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLectures(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  const handleAddLecture = async (data: any) => {
    try {
      // Parse attendees string into an array
      const attendeesList = data.attendeesNames 
        ? data.attendeesNames.split('\n').filter((name: string) => name.trim() !== '')
        : [];

      await addDoc(collection(db, 'lectures'), {
        ...data,
        attendeesCount: Number(data.attendeesCount),
        attendeesList,
        createdAt: serverTimestamp(),
      });
      reset();
      setActiveTab('list');
      alert('تم إضافة المحاضرة بنجاح!');
    } catch (error) {
      console.error('Error adding lecture:', error);
      alert('حدث خطأ أثناء الإضافة');
    }
  };

  const handleDeleteLecture = async (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذه المحاضرة؟')) {
      await deleteDoc(doc(db, 'lectures', id));
    }
  };

  const startEditingLecture = (lecture: any) => {
    setEditingLecture(lecture.id);
    resetEdit({
      title: lecture.title,
      date: lecture.date,
      organization: lecture.organization,
      targetAudience: lecture.targetAudience,
      attendeesCount: lecture.attendeesCount,
      attendeesNames: lecture.attendeesList?.join('\n') || ''
    });
  };

  const handleEditLecture = async (data: any) => {
    if (!editingLecture) return;
    try {
      const attendeesList = data.attendeesNames 
        ? data.attendeesNames.split('\n').filter((name: string) => name.trim() !== '')
        : [];

      await updateDoc(doc(db, 'lectures', editingLecture), {
        ...data,
        attendeesCount: Number(data.attendeesCount),
        attendeesList
      });
      setEditingLecture(null);
    } catch (error) {
      console.error('Error updating lecture:', error);
    }
  };

  const exportToExcel = () => {
    const exportData = lectures.map(l => ({
      'عنوان المحاضرة': l.title || '',
      'التاريخ': l.date || '',
      'المؤسسة المنفذة': l.organization || '',
      'الفئة المستهدفة': l.targetAudience || '',
      'عدد الحاضرين': l.attendeesCount || 0,
      'أسماء الحاضرين': l.attendeesList?.join('، ') || '',
      'تاريخ الإضافة': l.createdAt?.toDate ? l.createdAt.toDate().toLocaleDateString('ar-EG') : '',
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "المحاضرات");
    XLSX.writeFile(wb, "سجل_المحاضرات.xlsx");
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">المحاضرات والتوعية 📚</h1>
          <p className="text-sm text-gray-500">تسجيل المحاضرات، المؤسسات المنفذة، والحضور</p>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
          <button onClick={() => setActiveTab('list')} className={`px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${activeTab === 'list' ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>سجل المحاضرات</button>
          <button onClick={() => setActiveTab('add')} className={`px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${activeTab === 'add' ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>إضافة محاضرة</button>
        </div>
      </div>

      {activeTab === 'add' && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 max-w-3xl mx-auto">
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2"><BookOpen className="text-blue-600" /> إضافة محاضرة جديدة</h2>
          <form onSubmit={handleSubmit(handleAddLecture)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">عنوان المحاضرة</label>
                <input {...register('title', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">تاريخ المحاضرة</label>
                <input type="date" {...register('date', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">المؤسسة المنفذة</label>
                <input {...register('organization', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الفئة المستهدفة</label>
                <select {...register('targetAudience', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="النساء">النساء</option>
                  <option value="الفتيات">الفتيات</option>
                  <option value="الشباب">الشباب</option>
                  <option value="الرجال">الرجال</option>
                  <option value="عام">عام</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">عدد الحاضرين</label>
                <input type="number" {...register('attendeesCount', { required: true, min: 0 })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">أسماء الحاضرين (كل اسم في سطر)</label>
                <textarea {...register('attendeesNames')} rows={5} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" placeholder="أحمد محمد&#10;سارة علي&#10;..."></textarea>
              </div>
            </div>
            <div className="flex justify-end pt-4">
              <button type="submit" className="bg-blue-600 text-white px-8 py-2 rounded-xl font-bold hover:bg-blue-700 transition-colors flex items-center gap-2"><Plus size={20} /> حفظ المحاضرة</button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'list' && (
        <div className="space-y-4">
          <div className="flex justify-end gap-2 bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <button onClick={exportToExcel} className="flex items-center justify-center gap-2 bg-green-50 text-green-700 hover:bg-green-100 px-4 py-2 rounded-xl font-medium transition-colors">
              <FileSpreadsheet size={20} />
              <span>تصدير Excel</span>
            </button>
            <button onClick={() => window.print()} className="flex items-center justify-center gap-2 bg-gray-50 text-gray-700 hover:bg-gray-100 px-4 py-2 rounded-xl font-medium transition-colors">
              <Printer size={20} />
              <span>طباعة</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {lectures.map(lecture => (
              <div id={`lecture-${lecture.id}`} key={lecture.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                {editingLecture === lecture.id ? (
                  <form onSubmit={handleSubmitEdit(handleEditLecture)} className="space-y-3">
                    <input {...registerEdit('title')} placeholder="عنوان المحاضرة" className="w-full px-3 py-2 border rounded-lg text-sm font-bold" />
                    <div className="grid grid-cols-2 gap-2">
                      <input type="date" {...registerEdit('date')} className="w-full px-3 py-2 border rounded-lg text-sm" />
                      <input {...registerEdit('organization')} placeholder="المؤسسة المنفذة" className="w-full px-3 py-2 border rounded-lg text-sm" />
                      <select {...registerEdit('targetAudience')} className="w-full px-3 py-2 border rounded-lg text-sm">
                        <option value="النساء">النساء</option>
                        <option value="الفتيات">الفتيات</option>
                        <option value="الشباب">الشباب</option>
                        <option value="الرجال">الرجال</option>
                        <option value="عام">عام</option>
                      </select>
                      <input type="number" {...registerEdit('attendeesCount')} placeholder="عدد الحاضرين" className="w-full px-3 py-2 border rounded-lg text-sm" />
                    </div>
                    <textarea {...registerEdit('attendeesNames')} placeholder="أسماء الحاضرين (كل اسم في سطر)" rows={4} className="w-full px-3 py-2 border rounded-lg text-sm"></textarea>
                    <div className="flex gap-2 justify-end mt-2">
                      <button type="button" onClick={() => setEditingLecture(null)} className="text-gray-500 hover:bg-gray-100 p-2 rounded-lg"><X size={18} /></button>
                      <button type="submit" className="text-green-600 hover:bg-green-50 p-2 rounded-lg"><Save size={18} /></button>
                    </div>
                  </form>
                ) : (
                  <div>
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">{lecture.title}</h3>
                        <p className="text-sm text-gray-500 mt-1 flex items-center gap-1"><Building size={14} /> {lecture.organization}</p>
                      </div>
                      <div className="flex gap-1 no-print">
                        <button onClick={() => {
                          const el = document.getElementById(`lecture-${lecture.id}`);
                          if (el) {
                            el.classList.add('print-card');
                            window.print();
                            el.classList.remove('print-card');
                          }
                        }} className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors" title="طباعة"><Printer size={16} /></button>
                        <button onClick={() => startEditingLecture(lecture)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="تعديل"><Edit size={16} /></button>
                        <button onClick={() => handleDeleteLecture(lecture.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="حذف"><Trash2 size={16} /></button>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-2 text-sm mb-4 bg-gray-50 p-3 rounded-xl">
                      <div><span className="text-gray-500 block text-xs">التاريخ</span><span className="font-semibold">{lecture.date}</span></div>
                      <div><span className="text-gray-500 block text-xs">الفئة</span><span className="font-semibold">{lecture.targetAudience}</span></div>
                      <div><span className="text-gray-500 block text-xs">عدد الحضور</span><span className="font-semibold">{lecture.attendeesCount}</span></div>
                    </div>

                    {lecture.attendeesList && lecture.attendeesList.length > 0 && (
                      <div className="mt-4">
                        <h4 className="text-sm font-bold text-gray-700 mb-2 flex items-center gap-1"><Users size={16} /> أسماء الحاضرين:</h4>
                        <div className="bg-gray-50 p-3 rounded-xl max-h-40 overflow-y-auto text-sm text-gray-600">
                          <ul className="list-disc list-inside space-y-1">
                            {lecture.attendeesList.map((name: string, i: number) => (
                              <li key={i}>{name}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
            {lectures.length === 0 && (
              <div className="col-span-full bg-white rounded-2xl p-8 text-center border border-gray-100">
                <p className="text-gray-500">لا توجد محاضرات مسجلة</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
