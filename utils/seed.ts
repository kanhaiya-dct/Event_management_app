import { db } from '../db/drizzle';
import { events } from '../db/schema';

export const seedEvents = async () => {
  const existingEvents = await db.query.events.findMany();
  if (existingEvents.length > 0) return;

  await db.insert(events).values([
    {
      title: 'Global Hackathon 2024',
      description: 'A 48-hour challenge to build innovative solutions using AI and Blockchain. Join 500+ developers from around the world.',
      date: 'May 15, 2024 - 10:00 AM',
      location: 'Silicon Valley, CA',
      type: 'Hackathon',
      imageUrl: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?q=80&w=800&auto=format&fit=crop',
    },
    {
      title: 'React Native Workshop',
      description: 'Master the art of building cross-platform mobile apps with React Native and Expo. Hands-on training with experts.',
      date: 'June 02, 2024 - 02:00 PM',
      location: 'Online / Remote',
      type: 'Workshop',
      imageUrl: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?q=80&w=800&auto=format&fit=crop',
    },
    {
      title: 'Tech Founders Meetup',
      description: 'Network with fellow entrepreneurs and investors. Share insights and find your next co-founder.',
      date: 'June 10, 2024 - 06:00 PM',
      location: 'New York, NY',
      type: 'Meetup',
      imageUrl: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?q=80&w=800&auto=format&fit=crop',
    },
    {
      title: 'UX/UI Design Summit',
      description: 'Explore the latest trends in design and user experience. Learn from lead designers of top tech companies.',
      date: 'July 20, 2024 - 09:00 AM',
      location: 'London, UK',
      type: 'Workshop',
      imageUrl: 'https://images.unsplash.com/photo-1558655146-d09347e92766?q=80&w=800&auto=format&fit=crop',
    }
  ]);
};
