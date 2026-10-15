import { PartialType } from '@nestjs/swagger';
import { CreateBookDto } from './create-book.dto';

/**
 * All fields optional. Provided relation arrays replace the existing set;
 * omitted relation arrays are left unchanged.
 */
export class UpdateBookDto extends PartialType(CreateBookDto) {}
