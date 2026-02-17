use anchor_lang::prelude::*;

declare_id!("4FCq7kLKddQibobNmNd2tmAvkWXRZYiSBwP3Wm8MaLbX");

const MAX_USERNAME_LEN: usize = 50;
const USER_PROFILE_SPACE: usize = 8 + 32 + 4 + MAX_USERNAME_LEN + 1 + 1;

#[program]
pub mod crud {
    use super::*;

    pub fn create_profile(ctx: Context<CreateProfile>, username: String, age: u8) -> Result<()> {
        require!(
            username.len() <= MAX_USERNAME_LEN,
            CrudError::UsernameTooLong
        );
        let profile = &mut ctx.accounts.profile;
        profile.owner = *ctx.accounts.user.key;
        profile.username = username;
        profile.age = age;
        profile.bump = ctx.bumps.profile;
        msg!("created profile: {}", profile.username);
        Ok(())
    }

    pub fn update_profile(
        ctx: Context<UpdateProfile>,
        new_username: String,
        new_age: u8,
    ) -> Result<()> {
        require!(
            new_username.len() <= MAX_USERNAME_LEN,
            CrudError::UsernameTooLong
        );
        let profile = &mut ctx.accounts.profile;
        profile.username = new_username;
        profile.age = new_age;
        msg!("CHANGED a profile: {}", profile.username);
        Ok(())
    }
    pub fn delete_profile(ctx: Context<DeleteProfile>) -> Result<()> {
        msg!("Profile DELETED: {}", ctx.accounts.owner.key());
        Ok(())
    }
}

#[derive(Accounts)]
pub struct CreateProfile<'info> {
    #[account(
        init,
        payer = user,
        space = USER_PROFILE_SPACE,
        seeds = [b"profile", user.key().as_ref()],
        bump
    )]
    pub profile: Account<'info, UserProfile>,
    #[account(mut)]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}
#[derive(Accounts)]
pub struct UpdateProfile<'info> {
    #[account(
        mut,
        seeds = [b"profile", owner.key().as_ref()],
        bump = profile.bump,
        has_one = owner @ CrudError::Unauthorized
    )]
    pub profile: Account<'info, UserProfile>,
    pub owner: Signer<'info>,
}
#[derive(Accounts)]
pub struct DeleteProfile<'info> {
    #[account(
        mut,
        seeds=[b"profile", owner.key().as_ref()],
        bump = profile.bump,
        has_one = owner @ CrudError::Unauthorized,
        close = owner
    )]
    pub profile: Account<'info, UserProfile>,
    #[account(mut)]
    pub owner: Signer<'info>,
}
#[account]
pub struct UserProfile {
    pub owner: Pubkey,
    pub username: String,
    pub age: u8,
    pub bump: u8,
}
#[error_code]
pub enum CrudError {
    #[msg("Username too long")]
    UsernameTooLong,
    #[msg("Unauthorized")]
    Unauthorized,
}
