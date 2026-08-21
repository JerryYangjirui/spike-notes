import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Container,
  Paper,
  Stack,
  TextField,
  Typography,
  InputAdornment,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import SpikeAvatar from '../components/common/SpikeAvatar';
import {
  SUBJECT_SYLLABUS,
  getPractice,
  getPracticeCount,
  getPracticeKpIds,
  getPracticeRawText,
  type PracticeQuestion,
  type SubjectKey,
} from '../data/practice';
import { knowledgeData } from '../data/knowledge';

interface SubjectChipDef {
  key: SubjectKey;
  label: string;
}

const SUBJECT_CHIPS: SubjectChipDef[] = [
  { key: 'math', label: '数学 Mathematics' },
  { key: 'physics', label: '物理 Physics' },
  { key: 'chem', label: '化学 Chemistry' },
];

interface KpNameIndex {
  // Map keyed by kpId → human name from the knowledge dataset.
  byId: Record<string, string>;
}

/**
 * Look up the KP name from `all_knowledge.json` for the current subject.
 *
 * The same KP id can exist in multiple subjects (e.g. "1.1.1.1" appears in
 * math/physics/chem), so we filter by subject first.
 */
function buildKpNameIndex(subject: SubjectKey): KpNameIndex {
  const syllabus = SUBJECT_SYLLABUS[subject];
  const subj = knowledgeData.subjects.find((s) => s.syllabus === syllabus);
  const byId: Record<string, string> = {};
  if (!subj) return { byId };
  for (const topic of subj.topics) {
    for (const kp of topic.knowledge_points ?? []) {
      byId[kp.id] = kp.name;
    }
  }
  return { byId };
}

/** Practice page: subject switcher + KP list + per-question show/hide answer. */
export default function PracticePage() {
  const [subject, setSubject] = useState<SubjectKey>('math');
  const [selectedKpId, setSelectedKpId] = useState<string>('');
  const [search, setSearch] = useState('');
  // revealed[qNumber] = true means "show answer for this question"
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});

  const allKpIds = useMemo(() => getPracticeKpIds(subject), [subject]);
  const nameIndex = useMemo(() => buildKpNameIndex(subject), [subject]);

  const filteredKpIds = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allKpIds;
    return allKpIds.filter((id) => {
      if (id.toLowerCase().includes(q)) return true;
      const name = nameIndex.byId[id] ?? '';
      if (name.toLowerCase().includes(q)) return true;
      // Cheap keyword match against raw text — avoids re-parsing every KP.
      return getPracticeRawText(subject, id).toLowerCase().includes(q);
    });
  }, [allKpIds, nameIndex, search, subject]);

  // Default-select the first KP whenever the subject changes or when the
  // current selection becomes invalid.
  const safeSelectedKpId = selectedKpId && filteredKpIds.includes(selectedKpId)
    ? selectedKpId
    : filteredKpIds[0] ?? '';

  const questions = safeSelectedKpId
    ? getPractice(subject, safeSelectedKpId)
    : ([] as PracticeQuestion[]);

  const handleSubjectChange = (next: SubjectKey) => {
    setSubject(next);
    setSelectedKpId('');
    setRevealed({});
  };

  const handleSelectKp = (kpId: string) => {
    setSelectedKpId(kpId);
    setRevealed({});
  };

  const toggleAll = () => {
    if (questions.length === 0) return;
    const allOn = questions.every((q) => revealed[q.number]);
    if (allOn) {
      setRevealed({});
    } else {
      const next: Record<number, boolean> = {};
      for (const q of questions) next[q.number] = true;
      setRevealed(next);
    }
  };

  const allShown = questions.length > 0 && questions.every((q) => revealed[q.number]);

  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <SpikeAvatar size={56} />
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: 'primary.main' }}>
            练习题 Practice Bank
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            按 KP 练习，选择题号，先答再揭底
          </Typography>
        </Box>
      </Box>

      {/* Subject switch */}
      <Stack direction="row" spacing={1} sx={{ mb: 3, flexWrap: 'wrap', gap: 1 }}>
        {SUBJECT_CHIPS.map((s) => (
          <Chip
            key={s.key}
            label={s.label}
            color={subject === s.key ? 'primary' : 'default'}
            variant={subject === s.key ? 'filled' : 'outlined'}
            onClick={() => handleSubjectChange(s.key)}
            sx={{ fontWeight: 600 }}
          />
        ))}
      </Stack>

      {/* Search */}
      <TextField
        size="small"
        variant="outlined"
        placeholder="搜索 kp_id 或题目关键词"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ mb: 3, width: { xs: '100%', sm: 360 } }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" />
            </InputAdornment>
          ),
        }}
      />

      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3 }}>
        {/* Left: KP list */}
        <Paper
          elevation={0}
          sx={{
            p: 1.5,
            borderRadius: '4px',
            border: '1px solid',
            borderColor: 'divider',
            width: { xs: '100%', md: 280 },
            flexShrink: 0,
            alignSelf: 'flex-start',
            maxHeight: { md: '70vh' },
            overflow: 'auto',
          }}
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 800, px: 1, py: 0.5, color: 'text.secondary' }}>
            知识点列表（共 {filteredKpIds.length}）
          </Typography>
          {filteredKpIds.length === 0 && (
            <Typography variant="body2" sx={{ px: 1, py: 2, color: 'text.secondary' }}>
              没有匹配的知识点
            </Typography>
          )}
          <Stack spacing={0.5}>
            {filteredKpIds.map((id) => {
              const isActive = id === safeSelectedKpId;
              const count = getPracticeCount(subject, id);
              return (
                <Box
                  key={id}
                  component="button"
                  type="button"
                  onClick={() => handleSelectKp(id)}
                  sx={{
                    appearance: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                    bgcolor: isActive ? 'primary.light' : 'transparent',
                    color: isActive ? 'primary.main' : 'text.primary',
                    borderRadius: '4px',
                    px: 1,
                    py: 0.75,
                    font: 'inherit',
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1,
                    '&:hover': { bgcolor: isActive ? 'primary.light' : 'action.hover' },
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: isActive ? 800 : 600,
                        fontFamily: 'monospace',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {id}
                    </Typography>
                    {nameIndex.byId[id] && (
                      <Typography
                        variant="caption"
                        sx={{
                          display: 'block',
                          color: 'text.secondary',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {nameIndex.byId[id]}
                      </Typography>
                    )}
                  </Box>
                  <Chip
                    label={String(count)}
                    size="small"
                    sx={{
                      height: 20,
                      '& .MuiChip-label': { fontSize: 11, px: 1 },
                      bgcolor: isActive ? 'primary.main' : 'action.selected',
                      color: isActive ? '#fff' : 'text.secondary',
                    }}
                  />
                </Box>
              );
            })}
          </Stack>
        </Paper>

        {/* Right: question list */}
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          {safeSelectedKpId && (
            <>
              <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', mb: 2, gap: 2, flexWrap: 'wrap' }}>
                <Typography variant="h5" sx={{ fontWeight: 800 }}>
                  <Box component="span" sx={{ fontFamily: 'monospace', color: 'primary.main' }}>
                    {safeSelectedKpId}
                  </Box>
                  {nameIndex.byId[safeSelectedKpId] && (
                    <Box component="span" sx={{ ml: 1, color: 'text.primary' }}>
                      · {nameIndex.byId[safeSelectedKpId]}
                    </Box>
                  )}
                </Typography>
                <Button
                  size="small"
                  variant="outlined"
                  color="primary"
                  onClick={toggleAll}
                  disabled={questions.length === 0}
                >
                  {allShown ? '全部隐藏' : '全部显示'}
                </Button>
              </Box>

              {questions.length === 0 ? (
                <Paper elevation={0} sx={{ p: 3, borderRadius: '4px', border: '1px dashed', borderColor: 'divider' }}>
                  <Typography color="text.secondary">该知识点暂无练习题。</Typography>
                </Paper>
              ) : (
                <Stack spacing={2}>
                  {questions.map((q) => {
                    const isRevealed = !!revealed[q.number];
                    return (
                      <Paper
                        key={q.number}
                        elevation={0}
                        sx={{
                          p: 2.5,
                          borderRadius: '4px',
                          border: '1px solid',
                          borderColor: 'divider',
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1 }}>
                          <Box
                            component="span"
                            sx={{
                              fontWeight: 800,
                              color: 'primary.main',
                              fontFamily: 'monospace',
                              fontSize: 15,
                            }}
                          >
                            Q{q.number}.
                          </Box>
                          {q.marks > 0 && (
                            <Chip
                              size="small"
                              label={`[${q.marks} ${q.marks === 1 ? 'mark' : 'marks'}]`}
                              sx={{
                                height: 20,
                                '& .MuiChip-label': { fontSize: 11, px: 1 },
                                bgcolor: 'primary.light',
                                color: 'primary.main',
                              }}
                            />
                          )}
                        </Box>
                        <Typography
                          variant="body1"
                          sx={{ mb: 1.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
                        >
                          {q.text}
                        </Typography>
                        <Button
                          size="small"
                          variant="text"
                          onClick={() =>
                            setRevealed((prev) => ({ ...prev, [q.number]: !prev[q.number] }))
                          }
                          sx={{ textTransform: 'none', mb: isRevealed && q.answer ? 1 : 0 }}
                        >
                          {isRevealed ? '隐藏答案' : '显示答案'}
                        </Button>
                        {isRevealed && q.answer && (
                          <Box
                            sx={{
                              mt: 1,
                              p: 1.5,
                              borderRadius: '4px',
                              bgcolor: 'action.hover',
                              borderLeft: '3px solid',
                              borderColor: 'primary.main',
                              whiteSpace: 'pre-wrap',
                              wordBreak: 'break-word',
                              fontSize: 14,
                            }}
                          >
                            <Typography variant="caption" sx={{ fontWeight: 800, color: 'primary.main', mr: 1 }}>
                              答：
                            </Typography>
                            {q.answer}
                          </Box>
                        )}
                      </Paper>
                    );
                  })}
                </Stack>
              )}
            </>
          )}

          {!safeSelectedKpId && (
            <Paper elevation={0} sx={{ p: 4, borderRadius: '4px', border: '1px dashed', borderColor: 'divider' }}>
              <Typography color="text.secondary">从左侧选择一个知识点查看练习题。</Typography>
            </Paper>
          )}
        </Box>
      </Box>
    </Container>
  );
}
