import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from '../schemas/user.schema';
import { RegisterDto, LoginDto } from './dto/auth.dto';

export interface AuthResponse {
    access_token: string;
    user: {
        id: string;
        email: string;
        firstName: string;
        lastName: string;
        role: string;
        isEmailVerified: boolean;
    };
}

@Injectable()
export class AuthService {
    constructor(
        @InjectModel(User.name) private userModel: Model<UserDocument>,
        private jwtService: JwtService,
    ) { }

    async register(registerDto: RegisterDto): Promise<AuthResponse> {
        const { email, password, firstName, lastName, phone, role } = registerDto;

        // Check if user already exists
        const existingUser = await this.userModel.findOne({ email });
        if (existingUser) {
            throw new BadRequestException('User with this email already exists');
        }

        // Hash password
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Create user
        const user = new this.userModel({
            email,
            password: hashedPassword,
            firstName,
            lastName,
            phone,
            role,
            isEmailVerified: false,
            createdAt: new Date(),
            updatedAt: new Date(),
        });

        await user.save();

        // Generate JWT token
        const payload = {
            sub: user._id.toString(),
            email: user.email,
            role: user.role
        };
        const access_token = this.jwtService.sign(payload);

        return {
            access_token,
            user: {
                id: user._id.toString(),
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role,
                isEmailVerified: user.isEmailVerified,
            },
        };
    }

    async login(loginDto: LoginDto): Promise<AuthResponse> {
        const { email, password } = loginDto;

        // Find user by email
        const user = await this.userModel.findOne({ email });
        if (!user) {
            throw new UnauthorizedException('Invalid credentials');
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            throw new UnauthorizedException('Invalid credentials');
        }

        // Generate JWT token
        const payload = {
            sub: user._id.toString(),
            email: user.email,
            role: user.role
        };
        const access_token = this.jwtService.sign(payload);

        // Update last login
        user.lastLogin = new Date();
        user.updatedAt = new Date();
        await user.save();

        return {
            access_token,
            user: {
                id: user._id.toString(),
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role,
                isEmailVerified: user.isEmailVerified,
            },
        };
    }

    async validateUser(userId: string): Promise<User | null> {
        return this.userModel.findById(userId);
    }

    async getUserById(userId: string): Promise<User | null> {
        return this.userModel.findById(userId).select('-password');
    }
}
