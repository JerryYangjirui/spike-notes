import { Box } from '@mui/material';
import Hero from '../components/home/Hero';
import VocabPromo from '../components/home/VocabPromo';
import FeatureTriple from '../components/home/FeatureTriple';
import BadgeRow from '../components/home/BadgeRow';
import CourseCards from '../components/home/CourseCards';
import WhyUs from '../components/home/WhyUs';
import LatestBlog from '../components/home/LatestBlog';
import TestimonialStrip from '../components/home/TestimonialStrip';

/** Landing page — assembles all marketing sections. */
export default function HomePage() {
  return (
    <Box>
      <Hero />
      <FeatureTriple />
      <BadgeRow />
      <CourseCards />
      <VocabPromo />
      <WhyUs />
      <LatestBlog />
      <TestimonialStrip />
    </Box>
  );
}
