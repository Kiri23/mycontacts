using Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<Contact> Contacts => Set<Contact>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Contact>(entity =>
        {
            entity.ToTable("Contacts");

            entity.HasKey(c => c.ContactID);

            entity.Property(c => c.ContactID)
                  .HasColumnType("int")
                  .ValueGeneratedOnAdd();

            entity.Property(c => c.Name)
                  .HasColumnType("varchar(50)")
                  .UseCollation("SQL_Latin1_General_CP1_CI_AS")
                  .IsRequired();

            entity.Property(c => c.Phone)
                  .HasColumnType("varchar(10)")
                  .IsRequired();

            entity.Property(c => c.Fax)
                  .HasColumnType("varchar(10)");

            entity.Property(c => c.Email)
                  .HasColumnName("eMail")
                  .HasColumnType("varchar(50)");

            entity.Property(c => c.Notes)
                  .HasColumnType("varchar(max)");

            entity.Property(c => c.LastUpdateDate)
                  .HasColumnType("datetime")
                  .IsRequired();

            entity.Property(c => c.LastUpdateUserName)
                  .HasColumnType("varchar(20)")
                  .IsRequired();

            entity.HasIndex(c => c.Name)
                  .IsUnique()
                  .HasDatabaseName("IX_Contacts_Name");
        });
    }
}
