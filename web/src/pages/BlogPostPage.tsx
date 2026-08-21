import { useParams } from 'react-router-dom';
import { Container, Typography, Box, Divider } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Link } from 'react-router-dom';
import SpikeAvatar from '../components/common/SpikeAvatar';
import { getPostBySlug } from '../content/blog';
import NotFoundPage from './NotFoundPage';

/** Blog post detail page. */
export default function BlogPostPage() {
  const { slug = '' } = useParams();
  const post = getPostBySlug(slug);
  if (!post) return <NotFoundPage />;

  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Link to="/blog" style={{ textDecoration: 'none', color: 'inherit' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'text.secondary', mb: 2 }}>
          <ArrowBackIcon fontSize="small" /> 返回博客
        </Box>
      </Link>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
        <SpikeAvatar size={48} />
        <Box>
          <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 800 }}>
            {post.tag} · {post.date}
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            {post.title}
          </Typography>
        </Box>
      </Box>

      <Divider sx={{ mb: 3 }} />

      {post.body.map((para, i) => (
        <Typography key={i} variant="body1" sx={{ lineHeight: 1.9, mb: 2 }}>
          {para}
        </Typography>
      ))}
    </Container>
  );
}
