import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    UseGuards,
    Request,
    Query,
    ForbiddenException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { SpacesService } from './spaces.service';
import { CreateSpaceDto, UpdateSpaceDto } from './dto/space.dto';

@Controller('spaces')
export class SpacesController {
    constructor(private readonly spacesService: SpacesService) { }

    // Create a new space (brand owners only)
    @UseGuards(AuthGuard('jwt'))
    @Post()
    async create(@Body() createSpaceDto: CreateSpaceDto, @Request() req: any) {
        console.log('=== BACKEND CREATE SPACE DEBUG ===');
        console.log('Request user:', { userId: req.user.userId, role: req.user.role });
        console.log('Raw body received:', JSON.stringify(createSpaceDto, null, 2));

        // Only brand owners can create spaces
        if (req.user.role !== 'brand_owner') {
            console.log('REJECTED: User role is not brand_owner');
            throw new ForbiddenException('Only brand owners can create spaces');
        }

        console.log('User authorized, proceeding with space creation...');
        return this.spacesService.create(createSpaceDto, req.user.userId);
    }

    // Get all spaces with filters (public endpoint)
    @Get()
    async findAll(@Query() query: any) {
        const filters = {
            type: query.type,
            city: query.city,
            minCapacity: query.minCapacity ? parseInt(query.minCapacity) : undefined,
            maxCapacity: query.maxCapacity ? parseInt(query.maxCapacity) : undefined,
            minPrice: query.minPrice ? parseFloat(query.minPrice) : undefined,
            maxPrice: query.maxPrice ? parseFloat(query.maxPrice) : undefined,
            amenities: query.amenities ? query.amenities.split(',') : undefined,
            page: query.page ? parseInt(query.page) : 1,
            limit: query.limit ? parseInt(query.limit) : 10,
            sortBy: query.sortBy || 'createdAt',
            sortOrder: (query.sortOrder === 'asc' ? 'asc' : 'desc') as 'asc' | 'desc',
        };

        return this.spacesService.findAll(filters);
    }

    // Search spaces by text
    @Get('search')
    async searchSpaces(@Query('q') searchTerm: string, @Query() filters: any) {
        if (!searchTerm) {
            return [];
        }

        return this.spacesService.searchSpaces(searchTerm, filters);
    }

    // Get spaces owned by the current user (brand owners only)
    @UseGuards(AuthGuard('jwt'))
    @Get('my-spaces')
    async getMySpaces(@Request() req: any) {
        // Only brand owners can access this endpoint
        if (req.user.role !== 'brand_owner') {
            throw new ForbiddenException('Only brand owners can access this endpoint');
        }

        return this.spacesService.findByOwner(req.user.userId);
    }

    // Get a single space by ID (public endpoint)
    @Get(':id')
    async findOne(@Param('id') id: string) {
        return this.spacesService.findOne(id);
    }

    // Get availability for a specific space on a specific date
    @Get(':id/availability')
    async getAvailability(
        @Param('id') id: string,
        @Query('date') date: string,
    ) {
        if (!date) {
            throw new Error('Date parameter is required');
        }

        const targetDate = new Date(date);
        return this.spacesService.getAvailability(id, targetDate);
    }

    // Update a space (owner only)
    @UseGuards(AuthGuard('jwt'))
    @Patch(':id')
    async update(
        @Param('id') id: string,
        @Body() updateSpaceDto: UpdateSpaceDto,
        @Request() req: any,
    ) {
        return this.spacesService.update(id, updateSpaceDto, req.user.userId);
    }

    // Toggle space availability (owner only)
    @UseGuards(AuthGuard('jwt'))
    @Patch(':id/toggle-availability')
    async toggleAvailability(@Param('id') id: string, @Request() req: any) {
        return this.spacesService.toggleAvailability(id, req.user.userId);
    }

    // Delete a space (owner only)
    @UseGuards(AuthGuard('jwt'))
    @Delete(':id')
    async remove(@Param('id') id: string, @Request() req: any) {
        return this.spacesService.remove(id, req.user.userId);
    }
}
