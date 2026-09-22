using System.ComponentModel.DataAnnotations;

namespace Api.Models;

/// <summary>
/// Un contacto del repositorio. Es la única entidad de la aplicación.
///
/// Los nombres de columna y los tipos SQL vienen dados por el documento de
/// diseño y se configuran de forma explícita en AppDbContext.OnModelCreating,
/// no por convención de Entity Framework. La convención produciría nvarchar
/// para cada string, y la especificación pide varchar.
/// </summary>
public class Contact
{
    /// <summary>
    /// Llave primaria. La genera la base de datos: ninguna de las dos vías de
    /// alta —el formulario de contacto y la importación de CSV— aporta un
    /// identificador.
    /// </summary>
    public int ContactID { get; set; }

    /// <summary>
    /// Obligatorio. Es además el campo por el que la importación de CSV decide
    /// si un contacto ya existe, porque el archivo no trae identificadores.
    /// </summary>
    [Required]
    [MaxLength(50)]
    public string Name { get; set; } = string.Empty;

    /// <summary>
    /// Obligatorio. Se almacenan los diez dígitos sin formato. La máscara de
    /// presentación, (787) 622-2202, se aplica en la interfaz: con paréntesis
    /// y guiones el valor ocuparía catorce caracteres y no cabría en la
    /// columna.
    /// </summary>
    [Required]
    [MaxLength(10)]
    public string Phone { get; set; } = string.Empty;

    /// <summary>
    /// Opcional. Mismo criterio de almacenamiento que Phone.
    /// </summary>
    [MaxLength(10)]
    public string? Fax { get; set; }

    /// <summary>
    /// Opcional. La columna en la base se llama eMail, tal como aparece en el
    /// documento de diseño; el nombre de la propiedad sigue la convención de
    /// C#. El mapeo entre ambos se declara en OnModelCreating.
    ///
    /// La validación de sintaxis de correo se hace en la aplicación: la base
    /// solo restringe el largo.
    /// </summary>
    [MaxLength(50)]
    public string? Email { get; set; }

    /// <summary>
    /// Opcional y sin límite de largo.
    /// </summary>
    public string? Notes { get; set; }

    /// <summary>
    /// Momento en que este registro se escribió en el sistema. Lo asigna
    /// siempre el servidor, tanto al guardar desde el formulario como al
    /// importar un CSV: aunque el archivo traiga su propia fecha, esa
    /// corresponde a cuándo se editó la planilla de origen, no a cuándo entró
    /// aquí.
    /// </summary>
    [Required]
    public DateTime LastUpdateDate { get; set; }

    /// <summary>
    /// Usuario que realizó la escritura. Junto con LastUpdateDate forma la
    /// firma del registro, y por eso ninguno de los dos admite nulos: toda
    /// escritura los establece.
    /// </summary>
    [Required]
    [MaxLength(20)]
    public string LastUpdateUserName { get; set; } = string.Empty;
}
