import re, os

SUBJECTS = {
    'math':    ('IGCSE_Mathematics_0580.txt', 'Mathematics 0580'),
    'physics': ('IGCSE_Physics_0625.txt',     'Physics 0625'),
    'chem':    ('IGCSE_Chemistry_0620.txt',   'Chemistry 0620'),
}

group_re = re.compile(r'^== (\d+\.\d+) (.+?) ==$')
sub_re   = re.compile(r'^== (\d+\.\d+\.\d+) (.+?) ==$')
kp_re    = re.compile(r'^== (\d+\.\d+\.\d+\.\d+) (.+?) ==$')
any_header = re.compile(r'^== .+ ==$')

DONE_GROUPS = {'1.1', '1.2'}
TARGET = 30

out_dir = 'chunks'
os.makedirs(out_dir, exist_ok=True)

ALL = []
for key, (fname, subj_name) in SUBJECTS.items():
    with open(fname, encoding='utf-8') as f:
        lines = f.readlines()

    groups = {}
    group_kps = {}      # gid -> [(kp_id,title)]
    kp_blocks = {}      # kp_id -> [block lines]

    # first pass: map kp_id -> block lines (from header to next header)
    i = 0
    n = len(lines)
    while i < n:
        s = lines[i].strip()
        m = kp_re.match(s)
        if m:
            kp_id = m.group(1)
            block = [lines[i].rstrip('\n')]
            j = i + 1
            while j < n and not any_header.match(lines[j].strip()):
                block.append(lines[j].rstrip('\n'))
                j += 1
            kp_blocks[kp_id] = block
            i = j
            continue
        m = group_re.match(s)
        if m:
            groups[m.group(1)] = m.group(2)
        i += 1

    # second pass: assign kps to groups by id prefix
    for kp_id, blk in kp_blocks.items():
        gid = '.'.join(kp_id.split('.')[:2])
        if gid in DONE_GROUPS:
            continue
        # title from first line
        title = blk[0].strip().lstrip('=').strip().rstrip('=').strip()
        group_kps.setdefault(gid, []).append((kp_id, title))

    def gkey(g):
        a, b = g.split('.')
        return (int(a), int(b))
    ordered_groups = sorted([g for g in group_kps if g not in DONE_GROUPS], key=gkey)

    chunks = []
    cur = []
    cur_count = 0
    for g in ordered_groups:
        cnt = len(group_kps[g])
        if cur and (cur_count + cnt > TARGET):
            chunks.append(cur); cur = []; cur_count = 0
        cur.append(g); cur_count += cnt
    if cur:
        chunks.append(cur)

    for ci, ch in enumerate(chunks, 1):
        cname = f'CHUNK_{key}_{ci:02d}.txt'
        with open(os.path.join(out_dir, cname), 'w', encoding='utf-8') as out:
            out.write(f'SUBJECT: {subj_name}\n')
            out.write('NOTE: 对下列每个最细知识点（== N.M.x.y ==），在【原块】基础上做两件事：\n')
            out.write('  (A) 改写 V4：把「国际定义」改为英语官方定义(Cambridge IGCSE Core&Extended 4th ed. 风格)，并在其后插入「例题：」(2-3道带步骤英文例题，4空格缩进续行)；其余9字段(英文术语/国内对照/考点/可视化/实验/易错点/Spike提示词/趣味叙事)保留原值(可润色但勿删)。\n')
            out.write('  (B) 另写 V5：该知识点 5-8 道练习题(Cambridge 题风，command words + [marks] + 答：)。\n')
            out.write('不要写 1.1 / 1.2（已在 batch1 完成）。\n\n')
            total = 0
            for g in ch:
                out.write(f'===== GROUP: {g} {groups[g]} =====\n')
                for kp_id, title in group_kps[g]:
                    out.write(f'----- KP {kp_id} {title} -----\n')
                    out.write('\n'.join(kp_blocks[kp_id]))
                    out.write('\n\n')
                    total += 1
            out.write(f'# 本块共 {total} 个知识点\n')
        print(f'  {cname}: {len(ch)} groups, {total} KPs')

    tot = sum(len(group_kps[g]) for g in ordered_groups)
    ALL.append((subj_name, tot, len(chunks)))
    print(f'=== {subj_name}: 剩余 {tot} KPs, {len(chunks)} 块 ===\n')

print('### 全局 ###')
grand = 0
for sname, tot, nch in ALL:
    print(f'  {sname}: {tot} KPs, {nch} 块'); grand += tot
print(f'  合计剩余: {grand} KPs')
