const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'src/pages/AdminDashboard.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Remove supabase import if present and channel logic
content = content.replace(/import\s+\{\s*supabase\s*\}\s+from\s+['"]@\/integrations\/supabase\/client['"];?\n?/, '');

content = content.replace(/\/\/ Real-time subscription for courses[\s\S]*?supabase\.removeChannel\(securityChannel\);\n\s*};\n\s*}/, "");

// 2. Replace fetchCourses
content = content.replace(
  /async function fetchCourses\(\) \{\n\s*const \{ data \} = await supabase\.from\("courses"\)\.select\("\*"\).order\("created_at", \{ ascending: false \}\);\n\s*if \(data\) setCourses\(data\);\n\s*\}/g,
  `async function fetchCourses() {
    try { const data = await coursesApi.getAll(); setCourses(data); } catch (e) { console.error(e); }
  }`
);

// 3. Replace fetchCertificates
content = content.replace(
  /async function fetchCertificates\(\) \{\n\s*setCertLoading\(true\);\n\s*const \{ data \} = await supabase[\s\S]*?\.order\("issued_at", \{ ascending: false \}\);\n\s*if \(data\) setCertificates\(data\);\n\s*setCertLoading\(false\);\n\s*\}/,
  `async function fetchCertificates() {
    setCertLoading(true);
    try { const data = await certificatesApi.getAll ? await certificatesApi.getAll() : []; setCertificates(data); } catch (e) { console.error(e); }
    setCertLoading(false);
  }`
);

// 4. Replace fetchMessages
content = content.replace(
  /async function fetchMessages\(\) \{\n\s*const \{ data \} = await supabase\.from\("contact_messages"\).select\("\*"\)\.order\("created_at", \{ ascending: false \}\);\n\s*if \(data\) setMessages\(data\);\n\s*\}/,
  `async function fetchMessages() {
    try { const data = await contactApi.getAll(); setMessages(data); } catch (e) { console.error(e); }
  }`
);

// 5. Replace toggleMessageRead
content = content.replace(
  /async function toggleMessageRead\(id: string, read: boolean\) \{\n\s*await supabase\.from\("contact_messages"\)\.update\(\{ read: !read \}\)\.eq\("id", id\);\n\s*fetchMessages\(\);\n\s*\}/,
  `async function toggleMessageRead(id: string, read: boolean) {
    try { await contactApi.markRead(id); fetchMessages(); } catch (e) { console.error(e); }
  }`
);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Partial refactoring done.');
