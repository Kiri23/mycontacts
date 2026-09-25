namespace Api.Dtos;

public class ImportResult
{
    public int Imported { get; set; }
    public List<ImportFailure> Failed { get; set; } = new List<ImportFailure>();
}

public class ImportFailure
{
    public int Row { get; set; }
    public string Name { get; set; } = string.Empty;
    public List<string> Reasons { get; set; } = new List<string>();
}
