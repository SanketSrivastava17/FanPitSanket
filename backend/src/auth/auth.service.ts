import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from '../schemas/user.schema';
import { RegisterDto, LoginDto } from './dto/auth.dto';

export interface AuthResponse {
    access_token: string;
    refresh_token: string;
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

        // Generate JWT tokens
        const payload = {
            sub: user._id.toString(),
            email: user.email,
            role: user.role
        };
        const access_token = this.jwtService.sign(payload, { expiresIn: '15m' });
        const refresh_token = this.jwtService.sign(payload, { expiresIn: '30d' });

        // Store refresh token in user document
        user.refreshToken = refresh_token;
        await user.save();

        return {
            access_token,
            refresh_token,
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

        // Generate JWT tokens
        const payload = {
            sub: user._id.toString(),
            email: user.email,
            role: user.role
        };
        const access_token = this.jwtService.sign(payload, { expiresIn: '15m' });
        const refresh_token = this.jwtService.sign(payload, { expiresIn: '30d' });

        // Update last login and store refresh token
        user.lastLogin = new Date();
        user.updatedAt = new Date();
        user.refreshToken = refresh_token;
        await user.save();

        return {
            access_token,
            refresh_token,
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

    async refreshToken(refreshToken: string): Promise<{ access_token: string }> {
        try {
            // Verify the refresh token
            const payload = this.jwtService.verify(refreshToken);

            // Find user with this refresh token
            const user = await this.userModel.findOne({
                _id: payload.sub,
                refreshToken: refreshToken,
            });

            if (!user) {
                throw new UnauthorizedException('Invalid refresh token');
            }

            // Generate new access token
            const newPayload = {
                sub: user._id.toString(),
                email: user.email,
                role: user.role
            };
            const access_token = this.jwtService.sign(newPayload, { expiresIn: '15m' });

            return { access_token };
        } catch (error) {
            throw new UnauthorizedException('Invalid or expired refresh token');
        }
    }

    async logout(userId: string): Promise<void> {
        // Clear refresh token from database
        await this.userModel.findByIdAndUpdate(userId, {
            refreshToken: undefined,
            updatedAt: new Date(),
        });
    }

    async requestPasswordReset(email: string): Promise<{ message: string }> {
        const user = await this.userModel.findOne({ email });
        if (!user) {
            // Don't reveal if email exists or not for security
            return { message: 'If email exists, password reset instructions have been sent' };
        }

        // Generate reset token
        const resetToken = Math.random().toString(36).substring(2, 15) +
            Math.random().toString(36).substring(2, 15);

        // Set token expiry (1 hour from now)
        const resetExpiry = new Date();
        resetExpiry.setHours(resetExpiry.getHours() + 1);

        // Save reset token to user
        user.resetPasswordToken = resetToken;
        user.resetPasswordExpires = resetExpiry;
        user.updatedAt = new Date();
        await user.save();

        // TODO: Send email with reset token
        // For now, just log it (remove in production)
        console.log(`Password reset token for ${email}: ${resetToken}`);

        return { message: 'If email exists, password reset instructions have been sent' };
    }

    async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
        const user = await this.userModel.findOne({
            resetPasswordToken: token,
            resetPasswordExpires: { $gt: new Date() },
        });

        if (!user) {
            throw new BadRequestException('Invalid or expired reset token');
        }

        // Hash new password
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

        // Update user password and clear reset tokens
        user.password = hashedPassword;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;
        user.refreshToken = undefined; // Invalidate existing sessions
        user.updatedAt = new Date();
        await user.save();

        return { message: 'Password reset successfully' };
    }
}
