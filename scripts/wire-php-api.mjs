import fs from "fs";

function patchFile(path, fn) {
  let s = fs.readFileSync(path, "utf8");
  const next = fn(s);
  fs.writeFileSync(path, next);
  const left = (next.match(/Cloud\.admin/g) || []).length;
  console.log(path, "Cloud.admin left:", left);
}

patchFile("src/components/admin/StudentsPanel.jsx", (s) => {
  s = s.replace(/import Cloud from "\.\.\/\.\.\/lib\/cloud\.js";\r?\n/, "");
  s = s.replace(
    /import \{ persistLocal \} from "\.\.\/\.\.\/lib\/persist\.js";/,
    'import { persistLocal, apiAdd, apiPatch, apiRemove } from "../../lib/persist.js";'
  );
  s = s.replace(/\(\) => Cloud\.admin\("reg_update", \{ id: student\.id, patch \}\)/g, '() => apiPatch("registrations", student.id, patch)');
  s = s.replace(/\(\) => Cloud\.admin\("reg_add", \{ data: entry \}\)/g, '() => apiAdd("registrations", entry)');
  s = s.replace(/\(\) => Cloud\.admin\("progress_update", \{ id: editProgressId, patch: entry \}\)/g, '() => apiPatch("progress", editProgressId, entry)');
  s = s.replace(/\(\) => Cloud\.admin\("progress_add", \{ data: entry \}\)/g, '() => apiAdd("progress", entry)');
  s = s.replace(/\(\) => Cloud\.admin\("progress_remove", \{ id \}\)/g, '() => apiRemove("progress", id)');
  s = s.replace(/\(\) => Cloud\.admin\("task_add", \{ data: entry \}\)/g, '() => apiAdd("tasks", entry)');
  s = s.replace(/\(\) => Cloud\.admin\("task_update", \{ id: t\.id, patch: \{ done \} \}\)/g, '() => apiPatch("tasks", t.id, { done })');
  s = s.replace(/\(\) => Cloud\.admin\("task_remove", \{ id \}\)/g, '() => apiRemove("tasks", id)');
  s = s.replace(/\(\) => Cloud\.admin\("exam_update", \{ id: editExamId, patch: entry \}\)/g, '() => apiPatch("exams", editExamId, entry)');
  s = s.replace(/\(\) => Cloud\.admin\("exam_add", \{ data: entry \}\)/g, '() => apiAdd("exams", entry)');
  s = s.replace(/\(\) => Cloud\.admin\("exam_remove", \{ id \}\)/g, '() => apiRemove("exams", id)');
  // messages: often only local — wrap with apiAdd if persistLocal has one arg pattern
  s = s.replace(
    /persistLocal\(\s*\(\) => Store\.addMessage\(entry\)\s*\);/g,
    'persistLocal(\n      () => Store.addMessage(entry),\n      () => apiAdd("messages", entry)\n    );'
  );
  s = s.replace(
    /persistLocal\(\s*\(\) => Store\.addMessage\(entry\),\s*\(\) => Cloud\.admin\([^)]*\)\s*\);/g,
    'persistLocal(\n      () => Store.addMessage(entry),\n      () => apiAdd("messages", entry)\n    );'
  );
  return s;
});

patchFile("src/components/teacher/TeacherGradesPanel.jsx", (s) => {
  s = s.replace(/import Cloud from "\.\.\/\.\.\/lib\/cloud\.js";\r?\n/, "");
  s = s.replace(
    /import \{ persistLocal \} from "\.\.\/\.\.\/lib\/persist\.js";/,
    'import { persistLocal, apiAdd, apiPatch, apiRemove } from "../../lib/persist.js";'
  );
  s = s.replace(/\(\) => Cloud\.admin\("reg_update", \{ id: student\.id, patch \}\)/g, '() => apiPatch("registrations", student.id, patch)');
  s = s.replace(/\(\) => Cloud\.admin\("exam_update", \{ id: editExamId, patch: entry \}\)/g, '() => apiPatch("exams", editExamId, entry)');
  s = s.replace(/\(\) => Cloud\.admin\("exam_add", \{ data: entry \}\)/g, '() => apiAdd("exams", entry)');
  s = s.replace(/\(\) => Cloud\.admin\("exam_remove", \{ id \}\)/g, '() => apiRemove("exams", id)');
  return s;
});

patchFile("src/pages/Student.jsx", (s) => {
  s = s.replace(/import Cloud from "\.\.\/lib\/cloud\.js";\r?\n/, "");
  s = s.replace(
    /import \{ persistLocal \} from "\.\.\/lib\/persist\.js";/,
    'import { persistLocal, apiAdd, apiPatch } from "../lib/persist.js";'
  );
  s = s.replace(/\(\) => Cloud\.admin\("reg_update", \{ id: sid, patch \}\)/g, '() => apiPatch("registrations", sid, patch)');
  s = s.replace(/\(\) => Cloud\.admin\("task_update"[^)]*\)/g, '() => apiPatch("tasks", t.id, { submission: text, submittedAt: new Date().toISOString() })');
  s = s.replace(/\(\) => Cloud\.admin\("message_add"[^)]*\)/g, '() => apiAdd("messages", entry)');
  s = s.replace(/\(\) => Cloud\.sendMessage\([^)]*\)/g, '() => apiAdd("messages", entry)');
  return s;
});

patchFile("src/pages/Teacher.jsx", (s) => {
  s = s.replace(/import Cloud from "\.\.\/lib\/cloud\.js";\r?\n/, "");
  s = s.replace(
    /import \{ persistLocal \} from "\.\.\/lib\/persist\.js";/,
    'import { persistLocal, apiPatch } from "../lib/persist.js";'
  );
  s = s.replace(/\(\) => Cloud\.admin\("task_update", \{ id: t\.id, patch: \{ done: true \} \}\)/g, '() => apiPatch("tasks", t.id, { done: true })');
  return s;
});

patchFile("src/pages/Admin.jsx", (s) => {
  s = s.replace(
    /import \{ persistLocal \} from "\.\.\/lib\/persist\.js";/,
    'import { persistLocal, apiAdd, apiPatch, apiRemove, apiWipe, apiSetAll, apiSave } from "../lib/persist.js";'
  );
  // keep Cloud for visitor/openai settings that have no PHP endpoint
  s = s.replace(/\(\) => Cloud\.admin\("sup_update", \{ id: s\.id, patch \}\)/g, '() => apiPatch("supervisors", s.id, patch)');
  s = s.replace(/\(\) => Cloud\.admin\("sup_remove", \{ id: s\.id \}\)/g, '() => apiRemove("supervisors", s.id)');
  s = s.replace(/\(\) => Cloud\.admin\("reg_update", \{ id: r\.id, patch: \{ status: next \} \}\)/g, '() => apiPatch("registrations", r.id, { status: next })');
  s = s.replace(/\(\) => Cloud\.admin\("reg_update", \{ id: r\.id, patch: \{ supervisor: v \} \}\)/g, '() => apiPatch("registrations", r.id, { supervisor: v })');
  s = s.replace(/\(\) => Cloud\.admin\("reg_remove", \{ id: r\.id \}\)/g, '() => apiRemove("registrations", r.id)');
  s = s.replace(/\(\) => Cloud\.admin\("reg_clear", \{\}\)/g, '() => apiWipe("registrations")');
  s = s.replace(/\(\) => Cloud\.admin\("sched_update", \{ id: editId, patch: entry \}\)/g, '() => apiPatch("schedule", editId, entry)');
  s = s.replace(/\(\) => Cloud\.admin\("sched_add", \{ data: entry \}\)/g, '() => apiAdd("schedule", entry)');
  s = s.replace(/\(\) => Cloud\.admin\("sched_remove", \{ id \}\)/g, '() => apiRemove("schedule", id)');
  s = s.replace(/\(\) => Cloud\.admin\("sched_set", \{ data: \[\] \}\)/g, '() => apiWipe("schedule")');
  s = s.replace(/\(\) => Cloud\.admin\("mgmt_update", \{ id: editId, patch: entry \}\)/g, '() => apiPatch("management", editId, entry)');
  s = s.replace(/\(\) => Cloud\.admin\("mgmt_add", \{ data: entry \}\)/g, '() => apiAdd("management", entry)');
  s = s.replace(/\(\) => Cloud\.admin\("mgmt_remove", \{ id \}\)/g, '() => apiRemove("management", id)');
  s = s.replace(/\(\) => Cloud\.admin\("mgmt_set", \{ data: \[\] \}\)/g, '() => apiWipe("management")');
  s = s.replace(/\(\) => Cloud\.admin\("sup_add", \{ data: entry \}\)/g, '() => apiAdd("supervisors", entry)');
  s = s.replace(/\(\) => Cloud\.admin\("sup_update", \{ id: m\.id, patch \}\)/g, '() => apiPatch("supervisors", m.id, patch)');
  s = s.replace(/\(\) => Cloud\.admin\("sup_remove", \{ id \}\)/g, '() => apiRemove("supervisors", id)');
  s = s.replace(/\(\) => Cloud\.admin\("sup_set", \{ data: \[\] \}\)/g, '() => apiWipe("supervisors")');
  s = s.replace(/\(\) => Cloud\.admin\("live_update", \{ id: editId, patch: entry \}\)/g, '() => apiPatch("live", editId, entry)');
  s = s.replace(/\(\) => Cloud\.admin\("live_add", \{ data: entry \}\)/g, '() => apiAdd("live", entry)');
  s = s.replace(/\(\) => Cloud\.admin\("live_remove", \{ id \}\)/g, '() => apiRemove("live", id)');
  s = s.replace(/\(\) => Cloud\.admin\("live_set", \{ data: \[\] \}\)/g, '() => apiWipe("live")');
  s = s.replace(/\(\) => Cloud\.admin\("live_set", \{ data: imported \}\)/g, '() => apiSetAll("live", imported)');
  // Db upsert/remove → api
  s = s.replace(/if \(full\) await Db\.upsert\("supervisors", full\);/g, 'if (full) await apiSave("supervisors", full);');
  s = s.replace(/if \(supaOn\(\)\) Db\.remove\("supervisors", s\.id\);/g, 'apiRemove("supervisors", s.id);');
  s = s.replace(/if \(supaOn\(\)\) Db\.upsert\("supervisors", entry\);/g, 'apiSave("supervisors", entry);');
  s = s.replace(/if \(supaOn\(\)\) Db\.remove\("supervisors", id\);/g, 'apiRemove("supervisors", id);');
  return s;
});

console.log("batch done");
