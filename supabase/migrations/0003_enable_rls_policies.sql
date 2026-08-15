-- 0003_enable_rls_policies.sql
-- Enable RLS and define standard policies across all tables

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE author_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_update_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_update_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE article_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE author_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE article_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_forum_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_read_statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_recruitment_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_recruitment_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_handovers ENABLE ROW LEVEL SECURITY;

-- 1. Public Read Policies
CREATE POLICY "Public read for users" ON users FOR SELECT USING (true);
CREATE POLICY "Public read for articles" ON articles FOR SELECT USING (true);
CREATE POLICY "Public read for projects" ON projects FOR SELECT USING (true);
CREATE POLICY "Public read for posts" ON posts FOR SELECT USING (true);
CREATE POLICY "Public read for project_comments" ON project_comments FOR SELECT USING (true);
CREATE POLICY "Public read for post_comments" ON post_comments FOR SELECT USING (true);
CREATE POLICY "Public read for project_updates" ON project_updates FOR SELECT USING (true);
CREATE POLICY "Public read for project_update_comments" ON project_update_comments FOR SELECT USING (true);
CREATE POLICY "Public read for topics" ON topics FOR SELECT USING (true);
CREATE POLICY "Public read for forum_threads" ON forum_threads FOR SELECT USING (true);
CREATE POLICY "Public read for forum_entries" ON forum_entries FOR SELECT USING (true);
CREATE POLICY "Public read for collections" ON collections FOR SELECT USING (is_public = true OR auth.uid()::text = user_id);

-- 2. Owner Write Policies
CREATE POLICY "Owner update for users" ON users FOR UPDATE USING (auth.uid()::text = id);
CREATE POLICY "Owner write for articles" ON articles FOR ALL USING (auth.uid()::text = author_id);
CREATE POLICY "Owner write for projects" ON projects FOR ALL USING (auth.uid()::text = author_id);
CREATE POLICY "Owner write for posts" ON posts FOR ALL USING (auth.uid()::text = author_id);
CREATE POLICY "Owner write for project_comments" ON project_comments FOR ALL USING (auth.uid()::text = author_id);
CREATE POLICY "Owner write for post_comments" ON post_comments FOR ALL USING (auth.uid()::text = author_id);

-- 3. Social Likes & Follows Policies
CREATE POLICY "User write for project_likes" ON project_likes FOR ALL USING (auth.uid()::text = user_id);
CREATE POLICY "User write for post_likes" ON post_likes FOR ALL USING (auth.uid()::text = user_id);
CREATE POLICY "User write for article_likes" ON article_likes FOR ALL USING (auth.uid()::text = user_id);
CREATE POLICY "User write for user_follows" ON user_follows FOR ALL USING (auth.uid()::text = follower_id);
CREATE POLICY "User write for saved_articles" ON saved_articles FOR ALL USING (auth.uid()::text = user_id);
CREATE POLICY "User write for saved_posts" ON saved_posts FOR ALL USING (auth.uid()::text = user_id);
CREATE POLICY "User write for notification_read_statuses" ON notification_read_statuses FOR ALL USING (auth.uid()::text = user_id);
