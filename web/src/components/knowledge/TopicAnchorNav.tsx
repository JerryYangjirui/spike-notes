import { Box, Button, Stack, useMediaQuery } from '@mui/material';

export interface AnchorSubGroup {
  id: string;
  name: string;
}

export interface AnchorGroup {
  id: string;
  name: string;
  sub_groups?: AnchorSubGroup[];
}

export interface AnchorTopic {
  id: string;
  name: string;
  groups?: AnchorGroup[];
}

export interface TopicAnchorNavProps {
  topics: AnchorTopic[];
  activeId: string;
  onSelect: (id: string, kind: 'topic' | 'group' | 'subgroup') => void;
}

/**
 * Topic + Group + Sub-group anchor navigation.
 * Desktop → sticky left sidebar (topics → indented group links → indented sub-group links);
 * Mobile → horizontal scrollable topic tab row.
 */
export default function TopicAnchorNav({ topics, activeId, onSelect }: TopicAnchorNavProps) {
  const isMobile = useMediaQuery('(max-width: 768px)');

  if (isMobile) {
    return (
      <Box sx={{ display: 'flex', gap: 1, overflowX: 'auto', pb: 1, mb: 2 }}>
        {topics.map((t) => {
          const active = activeId === t.id || activeId.startsWith(`${t.id}.`);
          return (
            <Button
              key={t.id}
              onClick={() => onSelect(t.id, 'topic')}
              variant={active ? 'contained' : 'outlined'}
              color="primary"
              size="small"
              sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}
            >
              {t.name}
            </Button>
          );
        })}
      </Box>
    );
  }

  return (
    <Stack
      spacing={0.5}
      sx={{
        position: 'sticky',
        top: 88,
        maxHeight: 'calc(100vh - 100px)',
        overflowY: 'auto',
        overflowX: 'hidden',
        pr: 0.5,
        // 滚动条美化：宽度细，hover 高亮
        '&::-webkit-scrollbar': { width: 6 },
        '&::-webkit-scrollbar-track': { bgcolor: 'transparent' },
        '&::-webkit-scrollbar-thumb': {
          bgcolor: 'action.hover',
          borderRadius: 4,
        },
        '&::-webkit-scrollbar-thumb:hover': { bgcolor: 'action.selected' },
        // Firefox
        scrollbarWidth: 'thin',
        scrollbarColor: 'rgba(0,0,0,0.2) transparent',
      }}
    >
      {topics.map((t) => {
        const topicActive = activeId === t.id || activeId.startsWith(`${t.id}.`);
        return (
          <Box key={t.id}>
            <Button
              onClick={() => onSelect(t.id, 'topic')}
              sx={{
                justifyContent: 'flex-start',
                color: topicActive ? 'primary.main' : 'text.secondary',
                fontWeight: topicActive ? 800 : 600,
                borderLeft: '3px solid',
                borderColor: topicActive ? 'primary.main' : 'transparent',
                borderRadius: 0,
                pl: 1.5,
                py: 0.75,
                width: '100%',
              }}
            >
              {t.name}
            </Button>
            {t.groups && t.groups.length > 0 && (
              <Stack spacing={0.25} sx={{ pl: 3, mt: 0.25, mb: 0.5 }}>
                {t.groups.map((g) => {
                  const groupActive = activeId === g.id || activeId.startsWith(`${g.id}.`);
                  return (
                    <Box key={g.id}>
                      <Button
                        onClick={() => onSelect(g.id, 'group')}
                        sx={{
                          justifyContent: 'flex-start',
                          color: groupActive ? 'primary.main' : 'text.secondary',
                          fontWeight: groupActive ? 800 : 500,
                          fontSize: 12,
                          pl: 1.5,
                          py: 0.4,
                          borderRadius: 0,
                          whiteSpace: 'normal',
                          textAlign: 'left',
                          lineHeight: 1.3,
                          width: '100%',
                        }}
                      >
                        <Box
                          component="span"
                          sx={{ fontSize: 10, fontWeight: 800, mr: 0.75, opacity: 0.7 }}
                        >
                          {g.id}
                        </Box>
                        {g.name}
                      </Button>
                      {g.sub_groups && g.sub_groups.length > 0 && (
                        <Stack spacing={0.15} sx={{ pl: 3, mt: 0.15 }}>
                          {g.sub_groups.map((sg) => {
                            const sgActive = activeId === sg.id;
                            return (
                              <Button
                                key={sg.id}
                                onClick={() => onSelect(sg.id, 'subgroup')}
                                sx={{
                                  justifyContent: 'flex-start',
                                  color: sgActive ? 'primary.main' : 'text.secondary',
                                  fontWeight: sgActive ? 800 : 400,
                                  fontSize: 11,
                                  pl: 1.5,
                                  py: 0.3,
                                  borderRadius: 0,
                                  whiteSpace: 'normal',
                                  textAlign: 'left',
                                  lineHeight: 1.25,
                                  width: '100%',
                                }}
                              >
                                <Box
                                  component="span"
                                  sx={{ fontSize: 9, fontWeight: 800, mr: 0.6, opacity: 0.55 }}
                                >
                                  {sg.id}
                                </Box>
                                {sg.name}
                              </Button>
                            );
                          })}
                        </Stack>
                      )}
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Box>
        );
      })}
    </Stack>
  );
}
