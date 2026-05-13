const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./src/models/User');
const Post = require('./src/models/Post');
const Conversation = require('./src/models/Conversation');

dotenv.config();

const seedData = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        console.log('MongoDB Connected for Seeding...');

        // Clear existing data
        await User.deleteMany();
        await Post.deleteMany();
        await Conversation.deleteMany();

        // 1. Create Users
        const teacher = await User.create({
            name: 'Sarah Jenkins',
            email: 'sarah@edu.com',
            password: 'password123',
            role: 'teacher',
            bio: 'Math Teacher',
        });

        const student = await User.create({
            name: 'John Doe',
            email: 'john@edu.com',
            password: 'password123',
            role: 'student',
            bio: 'Computer Science Student',
        });

        const parent = await User.create({
            name: 'Mrs. Davis',
            email: 'davis@edu.com',
            password: 'password123',
            role: 'parent',
        });

        // Add friends
        teacher.friends.push(student._id, parent._id);
        student.friends.push(teacher._id);
        parent.friends.push(teacher._id);
        await teacher.save();
        await student.save();
        await parent.save();

        // 2. Create Conversation
        const conversation = await Conversation.create({
            participants: [teacher._id, student._id]
        });

        // 3. Create Posts
        await Post.create({
            authorId: teacher._id,
            title: 'Midterm Syllabus',
            content: 'Here is the midterm syllabus. Please review.',
            likes: [student._id]
        });

        await Post.create({
            authorId: student._id,
            title: 'Need help with chapter 4',
            content: 'Can someone explain the physics formulas in chapter 4?',
            likes: []
        });

        console.log('Seed data inserted successfully!');
        process.exit();
    } catch (error) {
        console.error('Error seeding data:', error);
        process.exit(1);
    }
};

seedData();
