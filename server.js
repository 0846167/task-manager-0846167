const express = require('express');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const PORT = process.env.PORT || 3000;
const app = express();

// ============ Supabase 配置 ============
// 请在 Supabase 项目 → Project Settings → API 中复制以下两项，替换下面的占位符；
// 也可以改为在 Vercel 的 Environment Variables 中配置同名环境变量。
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://quzuvdamtxcrapezggds.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF1enV2ZGFtdHhjcmFwZXpnZ2RzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg1OTM3NjUsImV4cCI6MjExNDE2OTc2NX0.3PD_yDPMQKEJRoVU-Et-wtwev2OEDxpm6IcqE-r0U80';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 建表 SQL（在 Supabase SQL Editor 中执行一次即可）：
// create table tasks (
//   id bigserial primary key,
//   title text not null,
//   priority text not null check (priority in ('高','中','低')),
//   done boolean not null default false,
//   created_at timestamptz not null default now()
// );

// 任务列表（按创建时间倒序，可按优先级筛选）
app.get('/api/tasks', async (req, res) => {
  const { priority } = req.query;
  let query = supabase.from('tasks').select('*').order('created_at', { ascending: false });
  if (priority && priority !== '全部') {
    query = query.eq('priority', priority);
  }
  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// 新增任务
app.post('/api/tasks', async (req, res) => {
  const { title, priority } = req.body;
  if (!title || !priority) return res.status(400).json({ error: '标题和优先级不能为空' });
  const { data, error } = await supabase
    .from('tasks')
    .insert({ title: title.trim(), priority, done: false })
    .select()
    .single();
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// 切换完成状态
app.put('/api/tasks/:id/toggle', async (req, res) => {
  const { id } = req.params;
  const { data: current } = await supabase.from('tasks').select('done').eq('id', id).single();
  const { data, error } = await supabase
    .from('tasks')
    .update({ done: !current.done })
    .eq('id', id)
    .select()
    .single();
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// 删除任务
app.delete('/api/tasks/:id', async (req, res) => {
  const { id } = req.params;
  const { error } = await supabase.from('tasks').delete().eq('id', id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`任务管理系统已启动: http://localhost:${PORT}`);
});
