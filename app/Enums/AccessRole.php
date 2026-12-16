<?php

namespace App\Enums;

enum AccessRole: string
{
    case Reviewer = 'reviewer';
    case Contributor = 'contributor';
}
